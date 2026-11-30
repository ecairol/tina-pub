import { parseABC } from './abc.js';
import { SYSTEMS, ROWS, ROW_LABELS, DEFAULT_FINGERS, buildButtons } from './layouts.js';
import * as audio from './audio.js';
import { SCALES, DEFAULT_SCALE, PATTERNS, scaleAbc } from './scales.js';
import { EXAMPLES } from './examples.js';
import { keyChords, chordVoicings } from './chords.js';
import { renderShell } from './shell.js';

const PAGE = document.body.dataset.page || 'tunes';

const STYLES = {
	along: { row: { C: 0, G: 0.4, acc: 1.2 }, dirChange: 0.2, rowChange: 1, sameFinger: 3 },
	across: { row: { C: 0, G: 0.2, acc: 1 }, dirChange: 1.2, rowChange: 0, sameFinger: 3 },
};
const DIR_LABELS = {
	arrows: { push: '→←', pull: '←→' },
	words: { push: 'PUSH', pull: 'PULL' },
};
const LANE = { acc: 1, C: 2, G: 3 };

// Pixel sizes. They must match the card and measure sizes in style.css.
const UNIT = 36;
const CARD = 32;
const MEASURE_EXTRA = 18;
const MEASURE_GAP = 10;
const GUTTER = 60;

const store = {
	get(key, fallback) {
		try {
			const v = localStorage.getItem(`concertina:${key}`);
			return v === null ? fallback : JSON.parse(v);
		} catch {
			return fallback;
		}
	},
	set(key, value) {
		try {
			localStorage.setItem(`concertina:${key}`, JSON.stringify(value));
		} catch {}
	},
	clearAll() {
		try {
			Object.keys(localStorage)
				.filter((key) => key.startsWith('concertina:'))
				.forEach((key) => localStorage.removeItem(key));
		} catch {}
	},
};

const state = {
	system: store.get('system', 'wheatstone'),
	fingers: store.get('fingers', {}),
	styles: store.get('styles', {}),
	showNames: store.get('showNames', true),
	sound: store.get('sound', true),
	instrument: store.get('instrument', 'harmonica'),
	palette: store.get('palette', 'blue-green'),
	dirStyle: store.get('dirStyle', 'arrows'),
	overrides: new Map(),
	result: [],
	index: new Map(),
	notes: [],
	title: '',
	buttons: [],
	chords: [],
	chordPicks: new Map(),
};

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

function currentStyle() {
	return state.styles[state.title] || 'along';
}

function fingerOf(button) {
	return state.fingers[button.id] ?? DEFAULT_FINGERS[button.side][button.col - 1];
}

// A finger that covers two or more columns in a row has to stretch to the outermost one.
function isReach(button, buttons) {
	const finger = fingerOf(button);
	const shared = buttons.filter((b) => b.side === button.side && b.row === button.row && b.id !== button.id && fingerOf(b) === finger);
	const outer = (b) => (b.side === 'L' ? -b.col : b.col);
	return shared.length > 0 && shared.every((b) => outer(button) > outer(b));
}

const REACH_COST = 0.3;
const staticCost = (o, style) => style.row[o.button.row] + (o.reach ? REACH_COST : 0);
const REACH_MARK = '<span class="reach" title="Stretch to reach this button">′</span>';

function buildIndex(buttons, style) {
	const index = new Map();
	for (const button of buttons) {
		for (const dir of ['push', 'pull']) {
			const midi = button[`${dir}Midi`];
			if (!index.has(midi)) {
				index.set(midi, []);
			}
			index.get(midi).push({ button, dir, finger: fingerOf(button), reach: isReach(button, buttons) });
		}
	}
	for (const list of index.values()) {
		list.sort((a, b) => staticCost(a, style) - staticCost(b, style));
	}
	return index;
}

function transition(a, b, style) {
	let cost = 0;
	if (a.dir !== b.dir) {
		cost += style.dirChange;
	}
	if (a.button.row !== b.button.row) {
		cost += style.rowChange;
	}
	if (a.button.side === b.button.side && a.finger === b.finger && a.button.id !== b.button.id) {
		cost += style.sameFinger;
	}
	return cost;
}

// Viterbi over each run of playable notes: pick the button sequence with the lowest total cost.
function solve(notes, index, style) {
	const result = new Array(notes.length).fill(null);
	let run = [];

	const decode = (ids) => {
		const cand = ids.map((i) => {
			const all = index.get(notes[i].midi);
			return state.overrides.has(i) ? [all[state.overrides.get(i) % all.length]] : all;
		});
		let cost = cand[0].map((o) => staticCost(o, style));
		const back = [];
		for (let k = 1; k < ids.length; k++) {
			const next = [];
			const ptr = [];
			for (const o of cand[k]) {
				let best = Infinity;
				let arg = 0;
				cand[k - 1].forEach((p, j) => {
					const c = cost[j] + transition(p, o, style);
					if (c < best) {
						best = c;
						arg = j;
					}
				});
				next.push(best + staticCost(o, style));
				ptr.push(arg);
			}
			cost = next;
			back.push(ptr);
		}
		let j = cost.indexOf(Math.min(...cost));
		for (let k = ids.length - 1; k >= 0; k--) {
			result[ids[k]] = cand[k][j];
			if (k > 0) {
				j = back[k - 1][j];
			}
		}
	};

	notes.forEach((note, i) => {
		if (index.get(note.midi)?.length) {
			run.push(i);
		} else if (run.length) {
			decode(run);
			run = [];
		}
	});
	if (run.length) {
		decode(run);
	}
	return result;
}

function buildMeasures(tokens) {
	const measures = [];
	const fresh = () => ({ items: [], ending: '', repStart: false, repEnd: false });
	let cur = fresh();
	for (const t of tokens) {
		if (t.type === 'bar') {
			const closesRepeat = t.text.startsWith(':');
			const opensRepeat = t.text.endsWith(':');
			if (cur.items.length) {
				cur.repEnd = closesRepeat;
				measures.push(cur);
			} else if (closesRepeat && measures.length) {
				measures[measures.length - 1].repEnd = true;
			}
			const repStart = cur.items.length ? false : cur.repStart;
			cur = fresh();
			cur.repStart = opensRepeat || repStart;
		} else if (t.type === 'ending') {
			cur.ending = t.text;
		} else {
			cur.items.push(t);
		}
	}
	if (cur.items.length) {
		measures.push(cur);
	}
	return measures;
}

const colWidth = (item) => Math.max(Math.round(item.dur * UNIT), CARD + 4);
const measureWidth = (m) => m.items.reduce((sum, item) => sum + colWidth(item), 0) + MEASURE_EXTRA;

// Split each ABC line into the fewest equal chunks of measures that fit the width.
function packRows(lines, avail, widthOf = measureWidth) {
	const rows = [];
	for (const measures of lines) {
		const n = measures.length;
		for (let k = 1; k <= n; k++) {
			const size = Math.ceil(n / k);
			const chunks = [];
			for (let i = 0; i < n; i += size) {
				chunks.push(measures.slice(i, i + size));
			}
			const fits = chunks.every((c) => c.reduce((s, m) => s + widthOf(m), 0) + MEASURE_GAP * (c.length - 1) <= avail);
			if (fits || k === n) {
				rows.push(...chunks);
				break;
			}
		}
	}
	return rows;
}

function pitchHtml(name) {
	return `${name.letter}${name.acc}<sub>${name.octave}</sub>`;
}

function cellHtml(item, col) {
	const hold = item.dur > 1 ? '<span class="hold"></span>' : '';
	if (item.type === 'rest') {
		return `<div class="cell cell-rest" style="grid-column:${col};grid-row:1/-1"><span class="rest-mark">rest</span></div>`;
	}
	const choice = state.result[item.idx];
	const pitch = `<span class="pitch">${pitchHtml(item.name)}</span>`;
	if (!choice) {
		return `<div class="cell" style="grid-column:${col};grid-row:1/-1">
			<span class="card missing" data-midi="${item.midi}" title="No button plays this note">${pitch}<span class="tab">?</span></span>${hold}</div>`;
	}
	const { button, dir, finger, reach } = choice;
	const options = state.index.get(item.midi);
	const alts = options.length > 1 ? `<span class="alts">${options.length}</span>` : '';
	const picked = state.overrides.has(item.idx) ? ' picked' : '';
	const title = `${ROW_LABELS[button.row]}, column ${button.col}, ${dir}. ${options.length > 1 ? 'Click for another button.' : ''}`;
	return `<div class="cell" style="grid-column:${col};grid-row:${LANE[button.row]}">
		<span class="card${picked}" data-i="${item.idx}" data-btn="${button.id}" data-dir="${dir}" data-midi="${item.midi}" title="${title}">
			${pitch}<span class="tab">${finger}${reach ? REACH_MARK : ''}<span class="hand-${button.side}">${button.side}</span></span><span class="dir dir-${state.dirStyle}">${DIR_LABELS[state.dirStyle][dir]}</span>${alts}
		</span>${hold}</div>`;
}

function measureHtml(m) {
	const cols = m.items.map((item) => `${colWidth(item)}px`).join(' ');
	const lanes = [1, 2, 3].map((r) => `<div class="lane-line" style="grid-row:${r}"></div>`).join('');
	const cells = m.items.map((item, i) => cellHtml(item, i + 1)).join('');
	const ending = m.ending ? `<span class="ending">${esc(m.ending)}.</span>` : '';
	const cls = ['measure', m.repStart && 'rep-start', m.repEnd && 'rep-end'].filter(Boolean).join(' ');
	return `<div class="${cls}" style="grid-template-columns:${cols}">${ending}${lanes}${cells}</div>`;
}

function renderTune(tune) {
	const avail = $('#output').clientWidth - GUTTER;
	const rows = packRows(tune.lines.map(buildMeasures), avail);
	const gutter = `<div class="gutter">${ROWS.map((r) => `<span class="gutter-${r}">${ROW_LABELS[r]}</span>`).join('')}</div>`;
	return rows.map((row) => `<div class="system">${gutter}<div class="measures">${row.map(measureHtml).join('')}</div></div>`).join('');
}

function renderKeyboard(buttons) {
	const label = (n) => n.replace('#', '♯').replace(/b(\d)/, '♭$1');
	const side = (s) => {
		const rows = ROWS.map((row) => {
			const keys = buttons
				.filter((b) => b.side === s && b.row === row)
				.map(
					(b) => `<button type="button" class="key row-${row}" data-btn="${b.id}" title="${ROW_LABELS[row]}, column ${b.col}. Click to change finger.">
						<span class="k-half k-push" data-midi="${b.pushMidi}">${label(b.push)}</span>
						<span class="k-half k-pull" data-midi="${b.pullMidi}">${label(b.pull)}</span>
						<span class="k-finger">${fingerOf(b)}${isReach(b, buttons) ? '′' : ''}</span>
					</button>`
				)
				.join('');
			return `<div class="krow krow-${row}">${keys}</div>`;
		});
		return `<div class="kside kside-${s}"><div class="kside-label hand-${s}">${s === 'L' ? 'Left (L)' : 'Right (R)'}</div>${rows.join('')}</div>`;
	};
	return side('L') + side('R');
}


// Use the first start octave where the instrument has every note of the scale.
function practiceAbc(buttons) {
	const playable = new Set(buttons.flatMap((b) => [b.pushMidi, b.pullMidi]));
	const args = [$('#scale').value, Number($('#octaves').value), $('#pattern').value];
	for (const shift of [0, -1, 1]) {
		const abc = scaleAbc(...args, shift);
		if (parseABC(abc).notes.every((n) => playable.has(n.midi))) {
			return abc;
		}
	}
	return scaleAbc(...args);
}

function renderTab() {
	const tune = parseABC(PAGE === 'scales' ? practiceAbc(state.buttons) : $('#abc').value);
	state.title = tune.title || 'Untitled';
	const style = STYLES[currentStyle()];
	state.index = buildIndex(state.buttons, style);
	state.notes = tune.notes;
	state.result = solve(tune.notes, state.index, style);

	const missing = state.result.filter((r) => r === null).length;
	$('#tune-title').textContent = state.title;
	$('#tune-meta').textContent = [tune.key && `Key: ${tune.key}`, tune.meter && `Meter: ${tune.meter}`, `${tune.notes.length} notes`, missing && `${missing} not playable`]
		.filter(Boolean)
		.join(' · ');
	$('#style').value = currentStyle();
	$('#output').innerHTML = tune.notes.length ? renderTune(tune) : '<p class="empty">Paste ABC notation to see the tablature.</p>';
}

const CHORD_MIN = 150;
const chordWidth = (chord) => Math.max((chord.voicing?.notes.length || 0) * (CARD + 4), CHORD_MIN) + MEASURE_EXTRA;

function buttonPitch(name) {
	const m = name.match(/^([A-G])([#b]?)(\d)$/);
	return { letter: m[1], acc: { '#': '♯', b: '♭' }[m[2]] || '', octave: m[3] };
}

function chordHtml(chord) {
	const c = chord.index;
	const total = chord.voicings.length;
	const next = total > 1 ? `<button type="button" class="chord-next" data-chord="${c}" title="Another way to play ${chord.name}">↻ ${(chord.pick % total) + 1}/${total}</button>` : '';
	const head = `<div class="chord-head"><span class="chord-name">${chord.name}</span><span class="chord-roman">${chord.roman}</span>${next}
		<button type="button" class="chord-play" data-chord="${c}" aria-label="Play ${chord.name}">▶</button></div>`;
	const lanes = [1, 2, 3].map((r) => `<div class="lane-line" style="grid-row:${r}"></div>`).join('');
	if (!chord.voicing) {
		return `<div class="measure chord" data-chord="${c}" style="grid-template-columns:${CHORD_MIN}px">${head}${lanes}
			<div class="cell cell-rest" style="grid-column:1;grid-row:1/-1"><span class="rest-mark">No way to play this chord in one direction</span></div></div>`;
	}
	const cells = chord.voicing.notes
		.map((n, k) => {
			const pitch = buttonPitch(n.dir === 'push' ? n.button.push : n.button.pull);
			const title = `${ROW_LABELS[n.button.row]}, column ${n.button.col}, ${n.dir}`;
			return `<div class="cell" style="grid-column:${k + 1};grid-row:${LANE[n.button.row]}">
				<span class="card" data-chord="${c}" data-n="${k}" data-btn="${n.button.id}" data-dir="${n.dir}" data-midi="${n.midi}" title="${title}">
					<span class="pitch">${pitchHtml(pitch)}</span><span class="tab">${n.finger}${n.reach ? REACH_MARK : ''}<span class="hand-${n.button.side}">${n.button.side}</span></span><span class="dir dir-${state.dirStyle}">${DIR_LABELS[state.dirStyle][n.dir]}</span>
				</span></div>`;
		})
		.join('');
	const cols = `repeat(${chord.voicing.notes.length}, ${CARD + 4}px)`;
	return `<div class="measure chord" data-chord="${c}" style="grid-template-columns:${cols};min-width:${CHORD_MIN + MEASURE_EXTRA}px">${head}${lanes}${cells}</div>`;
}

function renderChords() {
	const scale = SCALES.find((s) => s.id === $('#chord-key').value) || SCALES.find((s) => s.id === DEFAULT_SCALE);
	const reach = (b) => isReach(b, state.buttons);
	state.chords = keyChords(scale.key, $('#chord-set').value).map((chord, index) => {
		const voicings = chordVoicings(chord, state.buttons, fingerOf, reach);
		const pick = state.chordPicks.get(chord.name) || 0;
		return { ...chord, index, voicings, pick, voicing: voicings.length ? voicings[pick % voicings.length] : null };
	});
	state.title = `Chords in ${scale.label}`;
	$('#tune-title').textContent = state.title;
	$('#tune-meta').textContent = `${state.chords.length} chords · ${state.chords.map((c) => c.roman).join(' ')}`;
	const avail = $('#output').clientWidth - GUTTER;
	const rows = packRows([state.chords], avail, chordWidth);
	const gutter = `<div class="gutter">${ROWS.map((r) => `<span class="gutter-${r}">${ROW_LABELS[r]}</span>`).join('')}</div>`;
	$('#output').innerHTML = rows.map((row) => `<div class="system chord-system">${gutter}<div class="measures">${row.map(chordHtml).join('')}</div></div>`).join('');
}

function render() {
	state.buttons = buildButtons(SYSTEMS[state.system]);
	document.body.classList.toggle('hide-names', !state.showNames);
	document.body.dataset.palette = state.palette;
	const words = state.dirStyle === 'words';
	$('#legend-push').textContent = words ? 'PUSH = close' : `${DIR_LABELS.arrows.push} close (push)`;
	$('#legend-pull').textContent = words ? 'PULL = open' : `${DIR_LABELS.arrows.pull} open (pull)`;
	if (PAGE === 'chords') {
		renderChords();
	} else {
		renderTab();
	}
	$('#keyboard').innerHTML = renderKeyboard(state.buttons);
	$('#keyboard-title').textContent = 'Anglo 30-button C/G';
	preloadSamples();
}

function highlight(id, dir, on) {
	document.querySelectorAll(`.key[data-btn="${id}"]`).forEach((el) => el.classList.toggle(`hl-${dir}`, on));
}

const player = { timer: null, index: 0, steps: [] };
let flashTimer = null;

function clearPlayHighlight() {
	document.querySelectorAll('.card.playing').forEach((el) => el.classList.remove('playing'));
	document.querySelectorAll('.key.hl-push, .key.hl-pull').forEach((el) => el.classList.remove('hl-push', 'hl-pull'));
}

function setPlayButton(playing, label) {
	const button = $('#play');
	if (button) {
		button.setAttribute('aria-pressed', String(playing));
		button.querySelector('.play-label').textContent = label;
	}
}

function stopPlayback() {
	document.querySelector('.countdown')?.remove();
	clearTimeout(player.timer);
	player.timer = null;
	audio.stop();
	clearPlayHighlight();
	setPlayButton(false, 'Play');
}

function keepVisible(el) {
	const rect = el.getBoundingClientRect();
	const pinned = $('.keyboard-wrap.pinned');
	const bottom = pinned ? pinned.getBoundingClientRect().top : window.innerHeight;
	if (rect.top < 80 || rect.bottom > bottom - 16) {
		el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
	}
	const output = $('#output');
	const box = output.getBoundingClientRect();
	if (rect.left < box.left || rect.right > box.right) {
		output.scrollBy({ left: rect.left - box.left - box.width / 2, behavior: 'smooth' });
	}
}

// A step sounds one note or one chord for a number of beats and lights up its cards.
function buildSteps() {
	if (PAGE !== 'chords') {
		return state.notes.map((n, i) => ({ midis: [n.midi], beats: n.dur / 2, select: `.card[data-i="${i}"]` }));
	}
	const arpeggio = $('#chord-style').value === 'arpeggio';
	const order = state.chords.map((c) => c.index);
	if (order.length > 1) {
		order.push(order[0]);
	}
	const steps = [];
	for (const c of order) {
		const voicing = state.chords[c].voicing;
		if (!voicing) {
			continue;
		}
		if (arpeggio) {
			voicing.notes.forEach((n, k) => steps.push({ midis: [n.midi], beats: 0.5, select: `.card[data-chord="${c}"][data-n="${k}"]` }));
		}
		steps.push({ midis: voicing.notes.map((n) => n.midi), beats: 2, select: `.card[data-chord="${c}"]` });
	}
	return steps;
}

function lightUp(select) {
	const cards = [...document.querySelectorAll(select)];
	cards.forEach((card) => {
		card.classList.add('playing');
		highlight(card.dataset.btn, card.dataset.dir, true);
	});
	if (cards[0]) {
		keepVisible(cards[0]);
	}
}

function playStep() {
	clearPlayHighlight();
	const step = player.steps[player.index];
	if (!step) {
		stopPlayback();
		return;
	}
	const seconds = (step.beats * 60) / Number($('#tempo').value || 80);
	lightUp(step.select);
	audio.playChord(step.midis, Math.max(seconds * 0.92, 0.08));
	player.index++;
	player.timer = setTimeout(playStep, seconds * 1000);
}

async function startPlayback() {
	clearTimeout(flashTimer);
	setPlayButton(true, 'Loading…');
	await audio.unlock();
	updateSoundHint();
	player.steps = buildSteps();
	await audio.preload(new Set(player.steps.flatMap((s) => s.midis)));
	if (!isPlaying()) {
		return;
	}
	setPlayButton(true, 'Stop');
	if (PAGE === 'scales' && !$('#skip-countdown')?.checked && !(await countIn())) {
		return;
	}
	player.index = 0;
	playStep();
}

const isPlaying = () => $('#play')?.getAttribute('aria-pressed') === 'true';

// Shows 3, 2, 1 at the current tempo. Resolves false if the player stops during the count.
function countIn() {
	const beat = 60000 / Number($('#tempo').value || 80);
	const overlay = document.createElement('div');
	overlay.className = 'countdown';
	overlay.setAttribute('role', 'status');
	overlay.setAttribute('aria-live', 'assertive');
	document.body.append(overlay);
	return new Promise((resolve) => {
		let count = 3;
		const tick = () => {
			if (!isPlaying()) {
				overlay.remove();
				resolve(false);
				return;
			}
			if (count === 0) {
				overlay.remove();
				resolve(true);
				return;
			}
			overlay.innerHTML = `<span class="countdown-number">${count}</span>`;
			count--;
			player.timer = setTimeout(tick, beat);
		};
		tick();
	});
}

async function flashChord(c) {
	const voicing = state.chords[c]?.voicing;
	if (!voicing) {
		return;
	}
	stopPlayback();
	await audio.unlock();
	updateSoundHint();
	lightUp(`.card[data-chord="${c}"]`);
	audio.playChord(voicing.notes.map((n) => n.midi), 1.2);
	clearTimeout(flashTimer);
	flashTimer = setTimeout(clearPlayHighlight, 1400);
}

function updateSoundHint() {
	document.body.classList.toggle('audio-locked', state.sound && !audio.isReady());
}

function preloadSamples() {
	if (state.sound && audio.isReady()) {
		audio.preload(new Set(state.buttons.flatMap((b) => [b.pushMidi, b.pullMidi])));
	}
}

function enableAudio() {
	if (state.sound) {
		audio.unlock().then(() => {
			updateSoundHint();
			preloadSamples();
		});
	}
}

function playOnHover(container, selector, onEnter, onLeave) {
	let last = null;
	container.addEventListener('mouseover', (e) => {
		const el = e.target.closest(selector);
		if (el === last) {
			return;
		}
		if (last && onLeave) {
			onLeave(last);
		}
		last = el;
		if (el) {
			if (state.sound) {
				audio.play(Number(el.dataset.midi));
			}
			if (onEnter) {
				onEnter(el);
			}
		}
	});
	container.addEventListener('mouseleave', () => {
		if (last && onLeave) {
			onLeave(last);
		}
		last = null;
	});
}

function groupedKeyOptions() {
	const groups = new Map();
	for (const s of SCALES) {
		const letter = s.label.split(' ')[0];
		groups.set(letter, [...(groups.get(letter) || []), s]);
	}
	return [...groups]
		.map(([letter, scales]) => `<optgroup label="${letter}">${scales.map((s) => `<option value="${s.id}">${s.label}</option>`).join('')}</optgroup>`)
		.join('');
}

function initPlayControls() {
	$('#tempo').value = String(store.get('practiceTempo', 80));
	$('#tempo').addEventListener('change', () => store.set('practiceTempo', Number($('#tempo').value)));
	$('#play').addEventListener('click', () => {
		if ($('#play').getAttribute('aria-pressed') === 'true') {
			stopPlayback();
		} else {
			startPlayback();
		}
	});
}

function initChordsPage() {
	$('#chord-key').innerHTML = groupedKeyOptions();
	$('#chord-key').value = store.get('chordKey', DEFAULT_SCALE);
	if (!$('#chord-key').value) {
		$('#chord-key').value = DEFAULT_SCALE;
	}
	$('#chord-set').value = store.get('chordSet', 'all');
	$('#chord-style').value = store.get('chordStyle', 'block');
	for (const id of ['#chord-key', '#chord-set', '#chord-style']) {
		$(id).addEventListener('change', () => {
			store.set('chordKey', $('#chord-key').value);
			store.set('chordSet', $('#chord-set').value);
			store.set('chordStyle', $('#chord-style').value);
			stopPlayback();
			render();
		});
	}
	initPlayControls();
	$('#output').addEventListener('click', (e) => {
		const play = e.target.closest('.chord-play');
		const next = e.target.closest('.chord-next, .card[data-chord]');
		const target = play || next;
		if (!target) {
			return;
		}
		const c = Number(target.dataset.chord);
		const chord = state.chords[c];
		if (next && chord.voicings.length > 1) {
			state.chordPicks.set(chord.name, (chord.pick + 1) % chord.voicings.length);
			render();
		}
		flashChord(c);
	});
}

function init() {
	renderShell(PAGE);
	$('#show-names').checked = state.showNames;
	$('#sound').checked = state.sound;
	updateSoundHint();

	const systemSelects = document.querySelectorAll('.system-select');
	systemSelects.forEach((select) => {
		select.value = state.system;
		select.addEventListener('change', (e) => {
			state.system = e.target.value;
			systemSelects.forEach((other) => (other.value = state.system));
			state.overrides.clear();
			state.chordPicks.clear();
			store.set('system', state.system);
			stopPlayback();
			render();
		});
	});
	$('#style')?.addEventListener('change', (e) => {
		state.styles[state.title] = e.target.value;
		state.overrides.clear();
		store.set('styles', state.styles);
		render();
	});
	$('#show-names').addEventListener('change', (e) => {
		state.showNames = e.target.checked;
		store.set('showNames', state.showNames);
		render();
	});
	$('#sound').addEventListener('change', (e) => {
		state.sound = e.target.checked;
		store.set('sound', state.sound);
		enableAudio();
		updateSoundHint();
	});
	document.addEventListener('pointerdown', enableAudio);
	document.addEventListener('keydown', enableAudio);

	$('#reset-choices')?.addEventListener('click', () => {
		state.overrides.clear();
		render();
	});
	$('#reset-fingers').addEventListener('click', () => {
		state.fingers = {};
		store.set('fingers', state.fingers);
		state.chordPicks.clear();
		render();
	});

	if (PAGE === 'chords') {
		initChordsPage();
	} else if (PAGE === 'scales') {
		$('#scale').innerHTML = groupedKeyOptions();
		$('#scale').value = store.get('practiceScale', DEFAULT_SCALE);
		if (!$('#scale').value) {
			$('#scale').value = DEFAULT_SCALE;
		}
		initPlayControls();
		$('#skip-countdown').checked = store.get('skipCountdown', false);
		$('#skip-countdown').addEventListener('change', (e) => store.set('skipCountdown', e.target.checked));
		$('#octaves').value = String(store.get('practiceOctaves', 2));
		$('#pattern').innerHTML = PATTERNS.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
		$('#pattern').value = store.get('practicePattern', PATTERNS[0].id);
		for (const id of ['#scale', '#octaves', '#pattern']) {
			$(id).addEventListener('change', () => {
				state.overrides.clear();
				store.set('practiceScale', $('#scale').value);
				store.set('practiceOctaves', Number($('#octaves').value));
				store.set('practicePattern', $('#pattern').value);
				stopPlayback();
				render();
			});
		}
	} else {
		let timer;
		$('#abc').addEventListener('input', () => {
			clearTimeout(timer);
			timer = setTimeout(() => {
				state.overrides.clear();
				store.set('abc', $('#abc').value);
				render();
			}, 250);
		});
		document.querySelectorAll('.example').forEach((btn) =>
			btn.addEventListener('click', () => {
				$('#abc').value = EXAMPLES[btn.dataset.example];
				$('#abc').dispatchEvent(new Event('input'));
			})
		);
		const saved = store.get('abc', null);
		if (saved) {
			$('#abc').value = saved;
		}
	}

	let resizeTimer;
	window.addEventListener('resize', () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(render, 150);
	});

	$('#output').addEventListener('click', (e) => {
		const el = e.target.closest('.card[data-i]');
		if (!el) {
			return;
		}
		const i = Number(el.dataset.i);
		const all = state.index.get(state.notes[i].midi);
		if (all.length < 2) {
			return;
		}
		const current = all.indexOf(state.result[i]);
		state.overrides.set(i, (current + 1) % all.length);
		render();
		const again = document.querySelector(`.card[data-i="${i}"]`);
		if (again) {
			highlight(again.dataset.btn, again.dataset.dir, true);
			if (state.sound) {
				audio.play(Number(again.dataset.midi));
			}
		}
	});

	playOnHover(
		$('#output'),
		'.card[data-midi]',
		(el) => el.dataset.btn && highlight(el.dataset.btn, el.dataset.dir, true),
		(el) => el.dataset.btn && highlight(el.dataset.btn, el.dataset.dir, false)
	);
	playOnHover($('#keyboard'), '.k-half', (el) => el.classList.add('active'), (el) => el.classList.remove('active'));

	$('#keyboard').addEventListener('click', (e) => {
		const el = e.target.closest('.key');
		if (!el) {
			return;
		}
		const button = state.buttons.find((b) => b.id === el.dataset.btn);
		state.fingers[button.id] = (fingerOf(button) % 4) + 1;
		store.set('fingers', state.fingers);
		render();
	});

	$(`input[name="palette"][value="${state.palette}"]`).checked = true;
	$(`input[name="dir-style"][value="${state.dirStyle}"]`).checked = true;
	audio.setInstrument(state.instrument);
	$(`input[name="instrument"][value="${state.instrument}"]`).checked = true;
	document.querySelectorAll('input[name="instrument"]').forEach((radio) =>
		radio.addEventListener('change', (e) => {
			state.instrument = e.target.value;
			store.set('instrument', state.instrument);
			audio.setInstrument(state.instrument);
			preloadSamples();
			if (state.sound) {
				audio.play(72);
			}
		})
	);
	document.querySelectorAll('input[name="dir-style"]').forEach((radio) =>
		radio.addEventListener('change', (e) => {
			state.dirStyle = e.target.value;
			store.set('dirStyle', state.dirStyle);
			render();
		})
	);
	document.querySelectorAll('input[name="palette"]').forEach((radio) =>
		radio.addEventListener('change', (e) => {
			state.palette = e.target.value;
			store.set('palette', state.palette);
			render();
		})
	);

	const resetAll = $('#reset-all');
	let resetTimer;
	resetAll.addEventListener('click', () => {
		if (resetAll.dataset.confirm !== 'true') {
			resetAll.dataset.confirm = 'true';
			resetAll.textContent = 'Click again to reset';
			resetTimer = setTimeout(() => {
				resetAll.dataset.confirm = 'false';
				resetAll.textContent = 'Reset all settings';
			}, 4000);
			return;
		}
		clearTimeout(resetTimer);
		store.clearAll();
		location.reload();
	});

	const panel = $('#settings-panel');
	const toggle = $('#settings-toggle');
	const setOpen = (open) => {
		panel.hidden = !open;
		toggle.setAttribute('aria-expanded', String(open));
	};
	toggle.addEventListener('click', () => setOpen(panel.hidden));
	document.addEventListener('click', (e) => {
		if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) {
			setOpen(false);
		}
	});
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			setOpen(false);
		}
	});

	initPin();
	render();
}

function initPin() {
	const wrap = $('.keyboard-wrap');
	const button = $('#pin-keyboard');
	const reserveSpace = () => {
		document.body.style.paddingBottom = wrap.classList.contains('pinned') ? `${wrap.offsetHeight + 24}px` : '';
	};
	const apply = (pinned) => {
		wrap.classList.toggle('pinned', pinned);
		button.setAttribute('aria-pressed', String(pinned));
		button.querySelector('.pin-label').textContent = pinned ? 'Unpin' : 'Pin';
		reserveSpace();
	};
	button.addEventListener('click', () => {
		const pinned = !wrap.classList.contains('pinned');
		store.set('pinKeyboard', pinned);
		apply(pinned);
	});
	new ResizeObserver(reserveSpace).observe(wrap);
	apply(store.get('pinKeyboard', false));
}

init();
