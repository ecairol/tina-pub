import { parseABC } from './abc.js';
import { METERS, DEFAULT_METER, meterInfo, meterOrDefault, beatLabel, accent, countInBeats, chordBar } from './meter.js';
import { SYSTEMS, ROWS, ROW_LABELS, DEFAULT_FINGERS, buildButtons } from './layouts.js';
import * as audio from './audio.js';
import { SCALES, DEFAULT_SCALE, PATTERNS, scaleAbc } from './scales.js';
import { parseTuneUrl, fetchTune, settingAbc, tuneUrl, keyField } from './thesession.js';
import { parseJamdaUrl, fetchJamdaTune, jamdaAbc, jamdaUrl, jamdaPage } from './jamda.js';
import { keyChords, chordVoicings, openChord, octaveChord, defaultPick, voicingKey } from './chords.js';
import { renderShell } from './shell.js';

const PAGE = document.body.dataset.page || 'tunes';

const STYLES = {
	along: { row: { C: 0, G: 0.4, acc: 1.2 }, dirChange: 0.2, rowChange: 1, sameFinger: 3 },
	across: { row: { C: 0, G: 0.2, acc: 1 }, dirChange: 1.2, rowChange: 0, sameFinger: 3 },
};
const DIR_LABELS = {
	arrows: { push: '→←', pull: '←→' },
	words: { push: 'PUSH', pull: 'PULL' },
	none: { push: '', pull: '' },
};

const noteOnly = () => state.dirStyle === 'none';

const icon = (body, size = 12) =>
	`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" aria-hidden="true">${body}</svg>`;
const ICONS = {
	cycle: icon('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>'),
	plus: icon('<path d="M12 5v14M5 12h14"/>'),
	cross: icon('<path d="m6 6 12 12M18 6 6 18"/>'),
	play: '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M6 4v16l14-8z" fill="currentColor"/></svg>',
};
const CYCLE_ICON =
	'<svg viewBox="0 0 24 24" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>';

// The inside of a card: the small note name, the hand and finger (L1, R4′), and the bellows direction. "Only note" shows the note alone.
function cardBody(name, finger, reach, side, dir) {
	const pitch = `<span class="pitch">${pitchHtml(name)}</span>`;
	const handFinger = `<span class="tab"><span class="hand-${side}">${side}</span>${finger}${reach ? REACH_MARK : ''}</span>`;
	if (noteOnly()) {
		return `<span class="note-only">${pitchHtml(name)}</span>`;
	}
	const mark = state.dirStyle === 'arrows' ? ARROWS[dir] : DIR_LABELS[state.dirStyle][dir];
	return `${pitch}${handFinger}<span class="dir dir-${state.dirStyle}" aria-label="${dir}">${mark}</span>`;
}
const arrow = (d) => `<svg viewBox="0 0 28 10" width="28" height="10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="${d}"/></svg>`;
const ARROWS = {
	push: arrow('M1 5h9M7 2l3 3-3 3M27 5h-9M21 2l-3 3 3 3'),
	pull: arrow('M11 5H2M5 2 2 5l3 3M17 5h9M23 2l3 3-3 3'),
};
const LANE = { acc: 1, C: 2, G: 3 };
const FINGER_NAMES = { 1: 'index', 2: 'middle', 3: 'ring', 4: 'pinky' };

// For example "Left hand, middle finger, push".
function fingerTitle(side, finger, reach, dir) {
	const name = FINGER_NAMES[finger] ? `${FINGER_NAMES[finger]} finger` : `finger ${finger}`;
	return `${side === 'L' ? 'Left' : 'Right'} hand, ${name}${reach ? ' (stretch)' : ''}, ${dir}`;
}

// Pixel sizes. They must match the card and measure sizes in style.css.
const UNIT = 44;
const CARD = 40;
const MEASURE_EXTRA = 18;
const CHORD_GAP = 20;
const GUTTER = 88;
const gutterWidth = () => (noteOnly() ? 0 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter')) || GUTTER);
// "Only note" puts every card in one lane with no lane names, for players of other instruments.
const laneOf = (row) => (noteOnly() ? 1 : LANE[row]);
const laneLines = () => (noteOnly() ? [1] : [1, 2, 3]).map((r) => `<div class="lane-line" style="grid-row:${r}"></div>`).join('');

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
	styles: store.get('styles', {}),
	sound: store.get('sound', true),
	instrument: store.get('instrument', 'harmonica'),
	palette: store.get('palette', 'blue-green'),
	dirStyle: store.get('dirStyle', 'arrows'),
	overrides: new Map(),
	locked: new Map(),
	choiceKey: null,
	result: [],
	index: new Map(),
	notes: [],
	title: '',
	tune: null,
	buttons: [],
	chords: [],
	chordPicks: store.get('chordPicks', {}),
	chordVoicings: store.get('chordVoicings', {}),
	chordList: store.get('chordList', []),
	list: [],
};

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

function currentStyle() {
	return state.styles[state.title] || 'along';
}

function fingerOf(button) {
	return DEFAULT_FINGERS[button.side][button.col - 1];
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
// Choices are saved per page, system and tune as "button:dir:midi" for each note index.
// On load a saved choice applies only when that note still has the same pitch and the button still plays it.
const choiceKey = () => `${PAGE}|${state.system}|${state.title}|${state.notes.length}`;

function clearChoices() {
	state.overrides.clear();
	state.locked.clear();
	state.choiceKey = null;
}

function forgetChoices() {
	const all = store.get('choices', {});
	delete all[choiceKey()];
	store.set('choices', all);
	clearChoices();
}

function saveChoices() {
	const encode = (map) =>
		Object.fromEntries(
			[...map].flatMap(([i, j]) => {
				const midi = state.notes[i]?.midi;
				const option = state.index.get(midi)?.[j];
				return option ? [[i, `${option.button.id}:${option.dir}:${midi}`]] : [];
			})
		);
	const all = store.get('choices', {});
	all[state.choiceKey] = { picked: encode(state.overrides), locked: encode(state.locked) };
	store.set('choices', all);
}

function loadChoices() {
	state.overrides.clear();
	state.locked.clear();
	state.choiceKey = choiceKey();
	const saved = store.get('choices', {})[state.choiceKey];
	const decode = (entries, map) => {
		for (const [i, code] of Object.entries(entries || {})) {
			const [id, dir, midi] = code.split(':');
			const note = state.notes[i];
			const j = note && note.midi === Number(midi) ? state.index.get(note.midi).findIndex((o) => o.button.id === id && o.dir === dir) : -1;
			if (j >= 0) {
				map.set(Number(i), j);
			}
		}
	};
	decode(saved?.picked, state.overrides);
	decode(saved?.locked, state.locked);
}

function solve(notes, index, style) {
	const result = new Array(notes.length).fill(null);
	let run = [];

	const decode = (ids) => {
		const cand = ids.map((i) => {
			const all = index.get(notes[i].midi);
			const fixed = state.overrides.has(i) ? state.overrides.get(i) : state.locked.get(i);
			return fixed === undefined ? all : [all[fixed % all.length]];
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
				cur.endBar = t.text;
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
function packRows(lines, avail, widthOf = measureWidth, gap = 0) {
	const rows = [];
	for (const measures of lines) {
		const n = measures.length;
		for (let k = 1; k <= n; k++) {
			const size = Math.ceil(n / k);
			const chunks = [];
			for (let i = 0; i < n; i += size) {
				chunks.push(measures.slice(i, i + size));
			}
			const fits = chunks.every((c) => c.reduce((s, m) => s + widthOf(m), 0) + gap * (c.length - 1) <= avail);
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

// Neighbour cards in the same lane and bellows direction join into one block. "Only note" keeps them apart.
const joinsCards = () => !noteOnly();

function joinClass(left, right) {
	return joinsCards() ? `${left ? ' join-l' : ''}${right ? ' join-r' : ''}` : '';
}

// A card joins the next one when no hold line sits between them.
function tuneJoins(items) {
	const key = (item) => {
		const choice = item.type === 'note' && state.result[item.idx];
		return choice ? `${choice.button.row}:${choice.dir}` : null;
	};
	return items.map((item, i) => {
		const k = key(item);
		const prev = items[i - 1];
		const next = items[i + 1];
		const left = Boolean(k && prev && colWidth(prev) === CARD + 4 && key(prev) === k);
		const right = Boolean(k && next && colWidth(item) === CARD + 4 && key(next) === k);
		return joinClass(left, right);
	});
}

function cellHtml(item, col, join = '') {
	const hold = item.dur > 1 ? '<span class="hold"></span>' : '';
	if (item.type === 'rest') {
		return `<div class="cell cell-rest" style="grid-column:${col};grid-row:1/-1"><span class="rest-mark">rest</span></div>`;
	}
	const choice = state.result[item.idx];
	const pitch = `<span class="pitch">${pitchHtml(item.name)}</span>`;
	if (!choice) {
		const missing = noteOnly() ? '' : ' missing';
		return `<div class="cell" style="grid-column:${col};grid-row:1/-1">
			<span class="card${missing}" data-midi="${item.midi}" title="${noteOnly() ? '' : 'No button plays this note'}">${noteOnly() ? cardBody(item.name) : `${pitch}<span class="tab">?</span>`}</span>${hold}</div>`;
	}
	const { button, dir, finger, reach } = choice;
	if (noteOnly()) {
		return `<div class="cell" style="grid-column:${col};grid-row:${laneOf(button.row)}">
			<span class="card" data-i="${item.idx}" data-btn="${button.id}" data-dir="${dir}" data-midi="${item.midi}">${cardBody(item.name)}</span>${hold}</div>`;
	}
	const count = state.index.get(item.midi).length;
	const cycles = count > 1;
	const picked = state.overrides.has(item.idx) ? ' picked' : '';
	const title = `${fingerTitle(button.side, finger, reach, dir)}${cycles ? `. ${count} buttons play this note. Click for another.` : ''}`;
	// The whole column behind the card is a click target too, so the learner can click any lane to move the note.
	const hit = cycles ? `<div class="col-hit" data-i="${item.idx}" style="grid-column:${col};grid-row:1/-1" title="Click to use another button"></div>` : '';
	return `${hit}<div class="cell" style="grid-column:${col};grid-row:${laneOf(button.row)}">
		<span class="card${picked}${join}${cycles ? ' clickable' : ''}" data-i="${item.idx}" data-btn="${button.id}" data-dir="${dir}" data-midi="${item.midi}" title="${title}">
			${cardBody(item.name, finger, reach, button.side, dir)}${cycles ? `<span class="alts">${CYCLE_ICON}</span>` : ''}
		</span>${hold}</div>`;
}

function measureHtml(m) {
	const cols = m.items.map((item) => `${colWidth(item)}px`).join(' ');
	const barNo = m.number ? `<span class="bar-no">${m.number}</span>` : '';
	const lanes = laneLines();
	const joins = tuneJoins(m.items);
	const cells = m.items.map((item, i) => cellHtml(item, i + 1, joins[i])).join('');
	const ending = m.ending ? `<span class="ending">${esc(m.ending)}.</span>` : '';
	const cls = ['measure', m.repStart && 'rep-start', m.repEnd && 'rep-end', m.final && 'final'].filter(Boolean).join(' ');
	return `<div class="${cls}" style="grid-template-columns:${cols}">${ending}${barNo}${lanes}${cells}</div>`;
}

function renderTune(tune) {
	const avail = $('#output').clientWidth - gutterWidth();
	const lines = tune.lines.map(buildMeasures);
	numberBars(lines.flat());
	const rows = packRows(lines, avail);
	const gutter = `<div class="gutter">${ROWS.map((r) => `<span class="gutter-${r}">${ROW_LABELS[r]}</span>`).join('')}</div>`;
	return rows
		.map((row, r) => {
			const last = r === rows.length - 1;
			const bars = row.map((m, i) => measureHtml({ ...m, number: i ? 0 : m.number, final: last && i === row.length - 1 && !m.repEnd })).join('');
			return `<div class="system">${gutter}<div class="measures">${bars}</div></div>`;
		})
		.join('');
}

// Bar numbers count full bars, so a short first bar (a pickup) gets no number.
function numberBars(measures) {
	const length = (m) => m.items.reduce((sum, item) => sum + item.dur, 0);
	const pickup = measures.length > 1 && length(measures[0]) < length(measures[1]);
	measures.forEach((m, i) => {
		m.number = pickup ? i : i + 1;
	});
}

function renderKeyboard(buttons) {
	const label = (n) => n.replace('#', '♯').replace(/b(\d)/, '♭$1');
	const side = (s) => {
		const rows = ROWS.map((row) => {
			const keys = buttons
				.filter((b) => b.side === s && b.row === row)
				.map(
					(b) => `<div class="key row-${row}" data-btn="${b.id}" title="${ROW_LABELS[row]}, column ${b.col}">
						<span class="k-half k-push" data-midi="${b.pushMidi}">${label(b.push)}</span>
						<span class="k-half k-pull" data-midi="${b.pullMidi}">${label(b.pull)}</span>
					</div>`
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
	const newTune = PAGE === 'tunes' && state.tune && (tune.title || 'Untitled') !== state.title;
	state.tune = tune;
	state.title = tune.title || 'Untitled';
	if (PAGE === 'tunes') {
		updateTempoUnit(tune, newTune);
	}
	const style = STYLES[currentStyle()];
	state.index = buildIndex(state.buttons, style);
	state.notes = tune.notes;
	if (choiceKey() !== state.choiceKey) {
		loadChoices();
	}
	state.result = solve(tune.notes, state.index, style);

	const missing = state.result.filter((r) => r === null).length;
	// On Scales the scale name is the select in the title, so the heading shows only the rest.
	const scaleLabel = PAGE === 'scales' ? SCALES.find((s) => s.id === $('#scale').value)?.label || '' : '';
	$('#tune-title').textContent = state.title.slice(scaleLabel.length);
	$('#tune-meta').textContent = [tune.key && `Key: ${tune.key}`, tune.meter && `Meter: ${tune.meter}`, `${tune.notes.length} notes`, missing && `${missing} not playable`]
		.filter(Boolean)
		.join(' · ');
	const fingering = $(`input[name="fingering"][value="${currentStyle()}"]`);
	if (fingering) {
		fingering.checked = true;
	}
	if (PAGE === 'tunes') {
		$('.sheet').hidden = !tune.notes.length;
		updateStar();
	}
	$('#output').innerHTML = tune.notes.length ? renderTune(tune) : '<p class="empty">Paste ABC notation to see the tablature.</p>';
}

const CHORD_MIN = 190;
const chordWidth = (chord) => Math.max((chord.voicing?.notes.length || 0) * (CARD + 4), CHORD_MIN) + MEASURE_EXTRA;

function buttonPitch(name) {
	const m = name.match(/^([A-G])([#b]?)(\d)$/);
	return { letter: m[1], acc: { '#': '♯', b: '♭' }[m[2]] || '', octave: m[3] };
}

function chordHtml(chord, ref, kind) {
	const total = chord.voicings.length;
	const next = total > 1 ? `<button type="button" class="chord-next" data-chord="${ref}" title="Another way to play ${chord.name}">${ICONS.cycle} ${(chord.pick % total) + 1}/${total}</button>` : '';
	const roman = kind === 'key' ? `<span class="chord-roman">${chord.roman}</span>` : '';
	const edit =
		kind === 'key'
			? `<button type="button" class="chord-add" data-chord="${ref}" aria-label="Add ${chord.name} to my chords" title="Add to my chords">${ICONS.plus}</button>`
			: `<button type="button" class="chord-remove" data-chord="${ref}" aria-label="Remove ${chord.name} from my chords" title="Remove">${ICONS.cross}</button>`;
	const title = chord.octaves ? ` title="The root note in octaves. The concertina has no better way to play this chord."` : chord.open ? ` title="Root and fifth, no third"` : '';
	const head = `<div class="chord-head"><span class="chord-name"${title}>${chord.name}</span>${roman}${next}
		<span class="chord-actions">${edit}<button type="button" class="chord-play" data-chord="${ref}" aria-label="Play ${chord.name}">${ICONS.play}</button></span></div>`;
	const lanes = laneLines();
	if (!chord.voicing) {
		return `<div class="measure chord" data-chord="${ref}" style="grid-template-columns:${CHORD_MIN}px">${head}${lanes}
			<div class="cell cell-rest" style="grid-column:1;grid-row:1/-1"><span class="rest-mark">No way to play this chord in one direction</span></div></div>`;
	}
	const notes = chord.voicing.notes;
	const sameRow = (a, b) => Boolean(a && b && a.button.row === b.button.row && a.dir === b.dir);
	const cells = notes
		.map((n, k) => {
			const join = joinClass(sameRow(notes[k - 1], n), sameRow(n, notes[k + 1]));
			const pitch = buttonPitch(n.dir === 'push' ? n.button.push : n.button.pull);
			const title = fingerTitle(n.button.side, n.finger, n.reach, n.dir);
			return `<div class="cell" style="grid-column:${k + 1};grid-row:${laneOf(n.button.row)}">
				<span class="card${join}${total > 1 ? ' clickable' : ''}" data-chord="${ref}" data-n="${k}" data-btn="${n.button.id}" data-dir="${n.dir}" data-midi="${n.midi}" title="${title}">
					${cardBody(pitch, n.finger, n.reach, n.button.side, n.dir)}
				</span></div>`;
		})
		.join('');
	const cols = `repeat(${chord.voicing.notes.length}, ${CARD + 4}px)`;
	return `<div class="measure chord" data-chord="${ref}" style="grid-template-columns:${cols};min-width:${CHORD_MIN + MEASURE_EXTRA}px">${head}${lanes}${cells}</div>`;
}

// Full chords or root and fifth only, saved per key like the fingering per tune.
const chordVoicing = () => state.chordVoicings[$('#chord-key').value] || 'open';

function voiceChord(raw) {
	const reach = (b) => isReach(b, state.buttons);
	let chord = raw.quality === 'dim' ? octaveChord(raw) : chordVoicing() === 'open' ? openChord(raw) : raw;
	let voicings = chordVoicings(chord, state.buttons, fingerOf, reach);
	if (!voicings.length && !chord.octaves) {
		chord = octaveChord(raw);
		voicings = chordVoicings(chord, state.buttons, fingerOf, reach);
	}
	// The saved choice names its buttons, so it survives a change of system when the buttons still fit.
	const saved = voicings.findIndex((v) => voicingKey(v.notes) === state.chordPicks[chord.name]);
	const pick = saved >= 0 ? saved : defaultPick(chord, voicings);
	return { ...chord, raw, voicings, pick, voicing: voicings.length ? voicings[pick % voicings.length] : null };
}

// Refs: "k3" is the fourth chord of the key, "l3" is the fourth chord of the list.
function chordByRef(ref) {
	return (ref[0] === 'l' ? state.list : state.chords)[Number(ref.slice(1))];
}

function chordRowsHtml(container, chords, prefix, kind) {
	const items = chords.map((chord, k) => ({ chord, ref: `${prefix}${k}` }));
	const rows = packRows([items], container.clientWidth - gutterWidth(), (item) => chordWidth(item.chord), CHORD_GAP);
	const gutter = `<div class="gutter">${ROWS.map((r) => `<span class="gutter-${r}">${ROW_LABELS[r]}</span>`).join('')}</div>`;
	return rows
		.map((row) => `<div class="system chord-system">${gutter}<div class="measures">${row.map((item) => chordHtml(item.chord, item.ref, kind)).join('')}</div></div>`)
		.join('');
}

function renderChords() {
	const scale = SCALES.find((s) => s.id === $('#chord-key').value) || SCALES.find((s) => s.id === DEFAULT_SCALE);
	state.chords = keyChords(scale.key, $('#chord-set').value).map(voiceChord);
	state.title = `Chords in ${scale.label}`;
	$('#tune-meta').textContent = `${state.chords.length} chords · ${state.chords.map((c) => c.roman).join(' ')}`;
	$(`input[name="chord-voicing"][value="${chordVoicing()}"]`).checked = true;
	$('#output').innerHTML = chordRowsHtml($('#output'), state.chords, 'k', 'key');
	renderChordList();
}

function renderChordList() {
	state.list = state.chordList.map(voiceChord);
	const empty = !state.list.length;
	$('#list-meta').textContent = state.list.map((c) => c.name).join(' · ');
	$('#play-list').disabled = empty;
	$('#clear-list').hidden = empty;
	$('#chord-list').innerHTML = empty
		? `<p class="empty">Click <span class="chord-sample" role="img" aria-label="plus">${ICONS.plus}</span> on a chord above to add it here. Build a progression, for example G, C, G, D, and play it.</p>`
		: chordRowsHtml($('#chord-list'), state.list, 'l', 'list');
}

function render() {
	state.buttons = buildButtons(SYSTEMS[state.system]);
	document.body.dataset.palette = state.palette;
	if (PAGE === 'library' || PAGE === 'contact') {
		if (PAGE === 'library') {
			renderLibrary();
		}
		return;
	}
	const words = state.dirStyle === 'words';
	$('#legend-push').innerHTML = words ? 'PUSH = close' : `${ARROWS.push} close (push)`;
	$('#legend-pull').innerHTML = words ? 'PULL = open' : `${ARROWS.pull} open (pull)`;
	document.body.classList.toggle('no-concertina', noteOnly());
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

const player = { timer: null, index: 0, steps: [], button: null, active: false };
let flashTimer = null;

function clearPlayHighlight() {
	document.querySelectorAll('.card.playing').forEach((el) => el.classList.remove('playing'));
	document.querySelectorAll('.key.hl-push, .key.hl-pull').forEach((el) => el.classList.remove('hl-push', 'hl-pull'));
}

function setPlayButton(playing, label) {
	const button = player.button || $('#play');
	if (button) {
		button.setAttribute('aria-pressed', String(playing));
		button.querySelector('.play-label').textContent = label;
	}
	updateStopAll();
}

function stopPlayback() {
	document.querySelector('.countdown')?.remove();
	clearTimeout(player.timer);
	player.timer = null;
	audio.stop();
	clearPlayHighlight();
	document.querySelectorAll('.play-toggle').forEach((button) => {
		button.setAttribute('aria-pressed', 'false');
		button.querySelector('.play-label').textContent = button.dataset.label;
	});
	player.button = null;
	setActive(false);
}

function setActive(on) {
	player.active = on;
	document.body.classList.toggle('is-playing', on);
	updateStopAll();
}

// The floating Stop shows only while the pressed Play button is not fully on screen.
function updateStopAll() {
	const pressed = document.querySelector('.play-toggle[aria-pressed="true"]');
	let offscreen = true;
	if (pressed) {
		const rect = pressed.getBoundingClientRect();
		const top = $('.topbar')?.getBoundingClientRect().bottom ?? 0;
		const pinned = $('.keyboard-wrap.pinned');
		const bottom = pinned ? pinned.getBoundingClientRect().top : window.innerHeight;
		offscreen = rect.top < top || rect.bottom > bottom;
	}
	document.body.classList.toggle('stop-offscreen', offscreen);
}

function keepVisible(el) {
	const rect = el.getBoundingClientRect();
	const pinned = $('.keyboard-wrap.pinned');
	const bottom = pinned ? pinned.getBoundingClientRect().top : window.innerHeight;
	if (rect.top < 80 || rect.bottom > bottom - 16) {
		el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
	}
	const output = el.closest('#output, #chord-list') || $('#output');
	const box = output.getBoundingClientRect();
	if (rect.left < box.left || rect.right > box.right) {
		output.scrollBy({ left: rect.left - box.left - box.width / 2, behavior: 'smooth' });
	}
}

// The meter that times playback on this page. Scales have none and play in 4/4 without accents.
function currentMeter() {
	if (PAGE === 'chords') {
		return meterOrDefault($('#chord-meter').value);
	}
	return meterOrDefault(PAGE === 'tunes' ? state.tune?.meter : null);
}

const setTempoUnit = (m) => ($('#tempo-unit').textContent = `BPM (${beatLabel(m)})`);

// Takes the Q: tempo when a new tune loads.
function updateTempoUnit(tune, newTune) {
	const m = meterOrDefault(tune.meter);
	setTempoUnit(m);
	if (newTune && tune.tempo) {
		$('#tempo').value = String(Math.round((tune.tempo.bpm * tune.tempo.unit) / m.beat));
		$('#tempo').dispatchEvent(new Event('change'));
	}
}

const DOUBLE_BAR = /\|\]|\|\||\[\|/;

// Unfolds repeats and 1st/2nd endings into the order the measures are played.
function playOrder(measures) {
	const order = [];
	const done = new Set();
	let start = 0;
	let pass = 1;
	let ending = '';
	let firstLength = 0;
	let count = 0;
	const closeSection = (i) => {
		pass = 1;
		ending = '';
		start = i + 1;
	};
	for (let i = 0; i < measures.length; i++) {
		const m = measures[i];
		if (m.repStart && pass === 1) {
			start = i;
		}
		if (m.ending) {
			ending = m.ending;
			count = 0;
		}
		if (!ending || ending === String(pass)) {
			order.push(m);
		}
		count++;
		if (ending === '1') {
			firstLength = count;
		}
		if (m.repEnd && !done.has(i)) {
			done.add(i);
			pass = 2;
			ending = '';
			i = start - 1;
		} else if (m.repEnd && ending !== '1') {
			closeSection(i);
		} else if (ending && ending !== '1' && (DOUBLE_BAR.test(m.endBar || '') || measures[i + 1]?.repStart || count >= firstLength)) {
			closeSection(i);
		}
	}
	return order;
}

function tuneSteps(tune) {
	const meter = meterOrDefault(tune.meter);
	const accents = Boolean(meterInfo(tune.meter));
	const measures = buildMeasures(tune.lines.flat());
	const steps = [];
	playOrder(measures).forEach((m, k) => {
		const length = m.items.reduce((sum, item) => sum + item.dur * tune.unit, 0);
		// A short measure that opens a section is a pickup, so its notes end on the bar line.
		let pos = (k === 0 || m.repStart) && length < meter.bar - 1e-6 ? meter.bar - length : 0;
		for (const item of m.items) {
			const level = accents ? accent(pos, meter) : 1;
			steps.push({
				midis: item.type === 'note' ? [item.midi] : [],
				beats: (item.dur * tune.unit) / meter.beat,
				select: item.type === 'note' ? `.card[data-i="${item.idx}"]` : null,
				level,
			});
			pos += item.dur * tune.unit;
		}
	});
	return steps;
}

// A step sounds one note or one chord for a number of beats and lights up its cards.
// On Chords, only My chords plays as a sequence. Each chord fills one bar of the meter.
function buildSteps() {
	if (PAGE !== 'chords') {
		return tuneSteps(state.tune);
	}
	const arpeggio = $('#chord-style').value === 'arpeggio';
	const meter = currentMeter();
	return state.list.flatMap((_, k) => chordSteps(`l${k}`, meter, arpeggio));
}

function chordSteps(ref, meter, arpeggio) {
	const voicing = chordByRef(ref)?.voicing;
	if (!voicing) {
		return [];
	}
	return chordBar(meter, voicing.notes.length, arpeggio).map((hit) => {
		const one = hit.note !== null;
		return {
			midis: one ? [voicing.notes[hit.note].midi] : voicing.notes.map((n) => n.midi),
			beats: hit.beats,
			level: hit.level,
			select: one ? `.card[data-chord="${ref}"][data-n="${hit.note}"]` : `.card[data-chord="${ref}"]`,
		};
	});
}

function lightUp(select) {
	if (!select) {
		return;
	}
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
	audio.playChord(step.midis, Math.max(seconds * 0.92, 0.08), step.level);
	player.index++;
	player.timer = setTimeout(playStep, seconds * 1000);
}

async function startPlayback(button = $('#play')) {
	stopPlayback();
	clearTimeout(flashTimer);
	player.button = button;
	setActive(true);
	setPlayButton(true, 'Loading…');
	await audio.unlock();
	updateSoundHint();
	player.steps = buildSteps();
	await audio.preload(new Set(player.steps.flatMap((s) => s.midis)));
	if (!isPlaying()) {
		return;
	}
	setPlayButton(true, 'Stop');
	if (!$('#skip-countdown')?.checked && !(await countIn(PAGE === 'scales' ? 3 : countInBeats(currentMeter())))) {
		return;
	}
	player.index = 0;
	playStep();
}

const isPlaying = () => player.button?.getAttribute('aria-pressed') === 'true';

// Counts down at the current tempo. Resolves false if the player stops during the count.
function countIn(beats) {
	const beat = 60000 / Number($('#tempo').value || 80);
	const overlay = document.createElement('div');
	overlay.className = 'countdown';
	overlay.setAttribute('role', 'status');
	overlay.setAttribute('aria-live', 'assertive');
	document.body.append(overlay);
	return new Promise((resolve) => {
		let count = beats;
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

async function flashChord(ref) {
	const voicing = chordByRef(ref)?.voicing;
	if (!voicing) {
		return;
	}
	stopPlayback();
	clearTimeout(flashTimer);
	await audio.unlock();
	updateSoundHint();
	if ($('#chord-style').value === 'arpeggio') {
		const steps = chordSteps(ref, currentMeter(), true);
		await audio.preload(new Set(steps.flatMap((step) => step.midis)));
		stopPlayback();
		setActive(true);
		player.steps = steps;
		player.index = 0;
		playStep();
		return;
	}
	lightUp(`.card[data-chord="${ref}"]`);
	audio.playChord(voicing.notes.map((n) => n.midi), 1.2);
	clearTimeout(flashTimer);
	flashTimer = setTimeout(clearPlayHighlight, 1400);
}

// The hint shows only after a mouse hover finds the sound still locked, and hides once sound works.
function updateSoundHint() {
	if (!state.sound || audio.isReady()) {
		document.body.classList.remove('audio-locked');
	}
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
			if (state.sound && !player.active) {
				if (!audio.isReady() && matchMedia('(hover: hover)').matches) {
					document.body.classList.add('audio-locked');
				}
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

function initPlayControls(tempoKey = 'practiceTempo') {
	$('#tempo').value = String(store.get(tempoKey, 80));
	$('#tempo').addEventListener('change', () => store.set(tempoKey, Number($('#tempo').value)));
	document.querySelectorAll('.play-toggle').forEach((button) => {
		button.dataset.label = button.querySelector('.play-label').textContent;
		button.addEventListener('click', () => {
			if (button.getAttribute('aria-pressed') === 'true') {
				stopPlayback();
			} else {
				startPlayback(button);
			}
		});
	});
}

function initSkipCountdown() {
	$('#skip-countdown').checked = store.get('skipCountdown', false);
	$('#skip-countdown').addEventListener('change', (e) => store.set('skipCountdown', e.target.checked));
}

function initChordsPage() {
	$('#chord-key').innerHTML = groupedKeyOptions();
	$('#chord-key').value = store.get('chordKey', DEFAULT_SCALE);
	if (!$('#chord-key').value) {
		$('#chord-key').value = DEFAULT_SCALE;
	}
	$('#chord-set').value = store.get('chordSet', 'all');
	$('#chord-style').value = store.get('chordStyle', 'block');
	$('#chord-meter').innerHTML = METERS.map((m) => `<option value="${m.id}">${m.label}</option>`).join('');
	$('#chord-meter').value = store.get('chordMeter', DEFAULT_METER);
	if (!$('#chord-meter').value) {
		$('#chord-meter').value = DEFAULT_METER;
	}
	setTempoUnit(currentMeter());
	$('#chord-meter').addEventListener('change', () => {
		store.set('chordMeter', $('#chord-meter').value);
		setTempoUnit(currentMeter());
		stopPlayback();
	});
	for (const id of ['#chord-key', '#chord-set', '#chord-style']) {
		$(id).addEventListener('change', () => {
			store.set('chordKey', $('#chord-key').value);
			store.set('chordSet', $('#chord-set').value);
			store.set('chordStyle', $('#chord-style').value);
			stopPlayback();
			render();
		});
	}
	initPlayControls('chordTempo');
	initSkipCountdown();
	document.querySelector('main').addEventListener('click', (e) => {
		const target = e.target.closest('.chord-play, .chord-next, .chord-add, .chord-remove, .card[data-chord]');
		if (!target) {
			return;
		}
		const ref = target.dataset.chord;
		const chord = chordByRef(ref);
		if (target.matches('.chord-add')) {
			state.chordList.push(chord.raw);
			saveChordList();
			$(`.chord-add[data-chord="${ref}"]`)?.classList.add('added');
			setTimeout(() => $(`.chord-add[data-chord="${ref}"]`)?.classList.remove('added'), 900);
			return;
		}
		if (target.matches('.chord-remove')) {
			state.chordList.splice(Number(ref.slice(1)), 1);
			saveChordList();
			return;
		}
		if (!target.matches('.chord-play') && chord.voicings.length > 1) {
			state.chordPicks[chord.name] = voicingKey(chord.voicings[(chord.pick + 1) % chord.voicings.length].notes);
			store.set('chordPicks', state.chordPicks);
			render();
		}
		flashChord(ref);
	});
	$('#clear-list').addEventListener('click', () => {
		state.chordList = [];
		saveChordList();
	});
	playOnHover(
		$('#chord-list'),
		'.card[data-midi]',
		(el) => highlight(el.dataset.btn, el.dataset.dir, true),
		(el) => highlight(el.dataset.btn, el.dataset.dir, false)
	);
	document.querySelectorAll('input[name="chord-voicing"]').forEach((radio) =>
		radio.addEventListener('change', (e) => {
			state.chordVoicings[$('#chord-key').value] = e.target.value;
			store.set('chordVoicings', state.chordVoicings);
			stopPlayback();
			render();
		})
	);
}

function saveChordList() {
	store.set('chordList', state.chordList);
	if (player.button?.id === 'play-list') {
		stopPlayback();
	}
	renderChordList();
}

function setTuneSource(source) {
	$('#source-url').hidden = source !== 'url';
	$('#source-abc').hidden = source !== 'abc';
	document.querySelector(`input[name="source"][value="${source}"]`).checked = true;
	store.set('tuneSource', source);
}

const TUNE_SITES = {
	session: { label: 'The Session', fetch: fetchTune, abc: settingAbc, url: tuneUrl, key: keyField },
	jamda: { label: 'Jam-da', fetch: fetchJamdaTune, abc: jamdaAbc, url: jamdaUrl, key: (key) => key },
};
const siteOf = (tune) => TUNE_SITES[tune.site] || TUNE_SITES.session;
const URL_HELP = 'Paste the link of a tune page on <a href="https://thesession.org/" target="_blank" rel="noopener">thesession.org</a> or <a href="https://jamda.app/" target="_blank" rel="noopener">jamda.app</a>. The app loads its ABC notation.';

const outLink = (href, text) => Object.assign(document.createElement('a'), { href, textContent: text, target: '_blank', rel: 'noopener' });

function urlStatus(text, { error = false, tune, setting, link } = {}) {
	const status = $('#url-status');
	status.classList.toggle('is-error', error);
	status.textContent = text;
	if (link) {
		status.append(outLink(link.href, link.text), '.');
	}
	if (!tune) {
		return;
	}
	status.append(outLink(siteOf(tune).url(tune, setting), siteOf(tune).label), '.');
	// Jam-da asks for credit to the original source and its licence.
	if (setting?.source) {
		status.append(' Source: ', setting.source.url ? outLink(setting.source.url, setting.source.name) : setting.source.name);
		if (setting.licence) {
			status.append(', licence ', setting.licence.url ? outLink(setting.licence.url, setting.licence.code) : setting.licence.code);
		}
		status.append('.');
	}
}

// Shows the loaded tune in the setting select and the status line, or clears both.
function showSessionTune(tune, settingId) {
	const select = $('#tune-setting');
	$('.setting-field').hidden = !tune || tune.settings.length < 2;
	if (!tune) {
		store.set('sessionTune', null);
		$('#tune-url').value = '';
		urlStatus('');
		$('#url-status').innerHTML = URL_HELP;
		return;
	}
	const setting = tune.settings.find((x) => x.id === settingId) || tune.settings[0];
	select.innerHTML = '';
	tune.settings.forEach((x, i) => {
		const label = [`${i + 1}`, siteOf(tune).key(x.key), [x.member, x.year].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
		select.add(new Option(label, x.id, false, x.id === setting.id));
	});
	const kind = tune.type ? `, a ${tune.type}` : '';
	const count = tune.settings.length === 1 ? '1 setting' : `${tune.settings.length} settings`;
	urlStatus(`${tune.name}${kind}. ${count} on `, { tune, setting });
	return setting;
}

function loadSetting(tune, settingId) {
	const setting = showSessionTune(tune, settingId);
	store.set('sessionTune', { ...tune, current: setting.id });
	$('#abc').value = siteOf(tune).abc(tune, setting);
	$('#abc').dispatchEvent(new Event('input'));
}

let tuneRequest;
async function loadTuneUrl() {
	const ref = parseJamdaUrl($('#tune-url').value) || parseTuneUrl($('#tune-url').value);
	if (!ref) {
		urlStatus('Paste a link to a tune on thesession.org or jamda.app, for example https://thesession.org/tunes/475.', { error: true });
		return;
	}
	const site = TUNE_SITES[ref.site];
	tuneRequest?.abort();
	const request = (tuneRequest = new AbortController());
	urlStatus('Loading the tune…');
	try {
		const tune = await site.fetch(ref.id, request.signal);
		loadSetting(tune, ref.setting);
	} catch (err) {
		if (err.name === 'AbortError') {
			return;
		}
		if (err.message === 'closed') {
			urlStatus('This tune is not open for export. ', { error: true, link: { href: jamdaPage(ref.id), text: 'Open it on Jam-da' } });
		} else {
			urlStatus(err.message === 'not-found' ? `${site.label} has no tune at this link. Check the link.` : 'The tune did not load. Check your connection, or paste the ABC notation instead.', { error: true });
		}
	}
}

const LIBRARY_LIMIT = 8;
const REMOVE_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

const hashText = (text) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7).toString(36);

// The tune on the Tunes page as a library entry: a Session setting, or pasted ABC.
function currentEntry() {
	const abc = $('#abc').value.trim();
	if (!abc || !state.tune?.notes.length) {
		return null;
	}
	const session = store.get('sessionTune', null);
	const index = session ? session.settings.findIndex((x) => x.id === session.current) : -1;
	const site = session && siteOf(session);
	if (index >= 0 && site.abc(session, session.settings[index]) === abc) {
		const setting = session.settings[index];
		const meta = [session.type && session.type[0].toUpperCase() + session.type.slice(1), `Setting ${index + 1}`, site.key(setting.key), site.label];
		const id = session.site === 'jamda' ? `jamda:${session.id}:${setting.id}` : `session:${setting.id}`;
		return { id, title: session.name, meta: meta.filter(Boolean).join(' · '), url: site.url(session, setting) };
	}
	const meta = [state.tune.key && `Key: ${state.tune.key}`, state.tune.meter, 'ABC'];
	return { id: `abc:${hashText(abc)}`, title: state.title, meta: meta.filter(Boolean).join(' · '), abc };
}

function updateStar() {
	const entry = currentEntry();
	const saved = !!entry && store.get('library', []).some((x) => x.id === entry.id);
	const star = $('#star');
	star.setAttribute('aria-pressed', String(saved));
	star.title = saved ? 'Remove from My library' : 'Save to My library';
	star.setAttribute('aria-label', star.title);
}

// Counts each device that reaches the limit once, as a view of /e/library-full in Spacefast stats.
function reportLibraryFull() {
	if (store.get('libraryFullSent', false)) {
		return;
	}
	store.set('libraryFullSent', true);
	fetch('/e/library-full', { cache: 'no-store', keepalive: true }).catch(() => {});
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function showSubscribed() {
	document.querySelectorAll('.subscribe-form[data-source]').forEach((form) => form.replaceChildren(Object.assign(document.createElement('p'), { className: 'subscribe-done', textContent: 'Thank you. We will email you when new features are available.' })));
}

function initSubscribe() {
	if (store.get('subscribed', false)) {
		showSubscribed();
		return;
	}
	document.querySelectorAll('.subscribe-form[data-source]').forEach((form) => form.addEventListener('submit', subscribe));
}

async function subscribe(e) {
	e.preventDefault();
	const form = e.currentTarget;
	const status = form.querySelector('.subscribe-status');
	const data = Object.fromEntries(new FormData(form));
	data.name = data.name.trim();
	data.email = data.email.trim();
	status.classList.add('is-error');
	if (!data.name) {
		status.textContent = 'Type your name.';
		form.elements.name.focus();
		return;
	}
	if (!EMAIL_PATTERN.test(data.email)) {
		status.textContent = 'Type a valid email address.';
		form.elements.email.focus();
		return;
	}
	const button = form.querySelector('button');
	button.disabled = true;
	status.classList.remove('is-error');
	status.textContent = 'Sending…';
	try {
		const res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, source: form.dataset.source }) });
		const reply = await res.json().catch(() => null);
		if (!res.ok || !reply?.ok) {
			throw new Error(String(res.status));
		}
		store.set('subscribed', true);
		showSubscribed();
	} catch {
		status.classList.add('is-error');
		status.textContent = 'The form did not send. Try again later.';
		button.disabled = false;
	}
}

async function sendContact(e) {
	e.preventDefault();
	const form = e.currentTarget;
	const status = $('#contact-status');
	const data = Object.fromEntries(new FormData(form));
	for (const key of ['name', 'email', 'message']) {
		data[key] = data[key].trim();
	}
	const problem = !data.name ? ['name', 'Type your name.'] : !EMAIL_PATTERN.test(data.email) ? ['email', 'Type a valid email address.'] : !data.message ? ['message', 'Type a message.'] : null;
	if (problem) {
		status.classList.add('is-error');
		status.textContent = problem[1];
		form.elements[problem[0]].focus();
		return;
	}
	const button = form.querySelector('button');
	button.disabled = true;
	status.classList.remove('is-error');
	status.textContent = 'Sending…';
	try {
		const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
		const reply = await res.json().catch(() => null);
		if (!res.ok || !reply?.ok) {
			throw new Error(String(res.status));
		}
		form.replaceChildren(Object.assign(document.createElement('p'), { className: 'contact-done', textContent: 'Thank you for your message. I will get back to you shortly.' }));
	} catch {
		status.classList.add('is-error');
		status.textContent = 'The message did not send. Try again later.';
		button.disabled = false;
	}
}

function toggleStar() {
	const entry = currentEntry();
	if (!entry) {
		return;
	}
	const library = store.get('library', []);
	const index = library.findIndex((x) => x.id === entry.id);
	if (index >= 0) {
		library.splice(index, 1);
	} else if (library.length >= LIBRARY_LIMIT) {
		reportLibraryFull();
		$('#library-full').showModal();
		return;
	} else {
		library.push({ ...entry, added: Date.now() });
	}
	store.set('library', library);
	updateStar();
}

// Opens a library entry that the Library page sent with ?saved=<id>.
function openSavedTune() {
	const params = new URLSearchParams(location.search);
	const id = params.get('saved');
	if (!id) {
		return;
	}
	history.replaceState(null, '', location.pathname);
	const entry = store.get('library', []).find((x) => x.id === id);
	if (entry?.url) {
		setTuneSource('url');
		$('#tune-url').value = entry.url;
		loadTuneUrl();
	} else if (entry?.abc) {
		setTuneSource('abc');
		showSessionTune(null);
		$('#abc').value = entry.abc;
		store.set('abc', entry.abc);
	}
}

function renderLibrary() {
	const library = store.get('library', []);
	const list = $('#library-list');
	list.innerHTML = '';
	for (const entry of library) {
		const li = document.createElement('li');
		const link = document.createElement('a');
		link.className = 'library-tune';
		link.href = `/tunes?saved=${encodeURIComponent(entry.id)}`;
		link.append(Object.assign(document.createElement('b'), { textContent: entry.title }), Object.assign(document.createElement('span'), { textContent: entry.meta }));
		const remove = document.createElement('button');
		remove.type = 'button';
		remove.className = 'library-remove';
		remove.dataset.id = entry.id;
		remove.title = `Remove ${entry.title}`;
		remove.setAttribute('aria-label', remove.title);
		remove.innerHTML = REMOVE_ICON;
		li.append(link, remove);
		list.append(li);
	}
	list.hidden = !library.length;
	$('#library-empty').hidden = library.length > 0;
	$('#library-count').textContent = library.length ? `${library.length} of ${LIBRARY_LIMIT} tunes saved on this device.` : '';
}

function initLibraryPage() {
	$('#library-list').addEventListener('click', (e) => {
		const button = e.target.closest('.library-remove');
		if (button) {
			store.set('library', store.get('library', []).filter((x) => x.id !== button.dataset.id));
			renderLibrary();
		}
	});
}

function initTuneSource() {
	setTuneSource(store.get('tuneSource', 'url'));
	document.querySelectorAll('input[name="source"]').forEach((input) => input.addEventListener('change', () => setTuneSource(input.value)));
	$('#url-form').addEventListener('submit', (e) => {
		e.preventDefault();
		loadTuneUrl();
	});
	$('#tune-url').addEventListener('paste', () => setTimeout(loadTuneUrl));
	$('#tune-url').addEventListener('input', () => {
		if (!$('#tune-url').value.trim()) {
			tuneRequest?.abort();
			showSessionTune(null);
			$('#abc').value = '';
			$('#abc').dispatchEvent(new Event('input'));
		}
	});
	$('#tune-setting').addEventListener('change', () => {
		const tune = store.get('sessionTune', null);
		if (tune) {
			loadSetting(tune, Number($('#tune-setting').value));
		}
	});
	const saved = store.get('sessionTune', null);
	if (saved) {
		$('#tune-url').value = siteOf(saved).url(saved);
		showSessionTune(saved, saved.current);
	}	$('#star').addEventListener('click', toggleStar);
	$('#library-full').addEventListener('click', (e) => {
		if (e.target === e.currentTarget) {
			e.currentTarget.close();
		}
	});
	openSavedTune();
}

function init() {
	renderShell(PAGE);
	initSubscribe();
	$('#sound').checked = state.sound;
	updateSoundHint();

	const systemSelects = document.querySelectorAll('.system-select');
	systemSelects.forEach((select) => {
		select.value = state.system;
		select.addEventListener('change', (e) => {
			state.system = e.target.value;
			systemSelects.forEach((other) => (other.value = state.system));
			clearChoices();
			store.set('system', state.system);
			stopPlayback();
			render();
		});
	});
	document.querySelectorAll('input[name="fingering"]').forEach((radio) =>
		radio.addEventListener('change', (e) => {
			forgetChoices();
			state.styles[state.title] = e.target.value;
			store.set('styles', state.styles);
			render();
		})
	);
	$('#sound').addEventListener('change', (e) => {
		state.sound = e.target.checked;
		store.set('sound', state.sound);
		enableAudio();
		updateSoundHint();
	});
	document.addEventListener('pointerdown', enableAudio);
	document.addEventListener('keydown', enableAudio);
	const stopAll = () => {
		clearTimeout(flashTimer);
		stopPlayback();
	};
	$('#stop-all').addEventListener('click', stopAll);
	let stopFrame;
	const queueStopCheck = () => {
		if (player.active && !stopFrame) {
			stopFrame = requestAnimationFrame(() => {
				stopFrame = null;
				updateStopAll();
			});
		}
	};
	window.addEventListener('scroll', queueStopCheck, { passive: true });
	window.addEventListener('resize', queueStopCheck);
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			stopAll();
		}
	});

	$('#reset-choices')?.addEventListener('click', () => {
		forgetChoices();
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
		initSkipCountdown();
		$('#octaves').value = String(store.get('practiceOctaves', 2));
		$('#pattern').innerHTML = PATTERNS.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
		$('#pattern').value = store.get('practicePattern', PATTERNS[0].id);
		for (const id of ['#scale', '#octaves', '#pattern']) {
			$(id).addEventListener('change', () => {
				clearChoices();
				store.set('practiceScale', $('#scale').value);
				store.set('practiceOctaves', Number($('#octaves').value));
				store.set('practicePattern', $('#pattern').value);
				stopPlayback();
				render();
			});
		}
	} else if (PAGE === 'library') {
		initLibraryPage();
	} else if (PAGE === 'contact') {
		$('#contact-form').addEventListener('submit', sendContact);
	} else {
		initPlayControls('tuneTempo');
		initSkipCountdown();
		let timer;
		$('#abc').addEventListener('input', () => {
			clearTimeout(timer);
			timer = setTimeout(() => {
				stopPlayback();
				clearChoices();
				store.set('abc', $('#abc').value);
				render();
			}, 250);
		});
		document.querySelectorAll('.example').forEach((btn) =>
			btn.addEventListener('click', () => {
				$('#tune-url').value = btn.dataset.url;
				loadTuneUrl();
			})
		);
		const saved = store.get('abc', null);
		if (saved) {
			$('#abc').value = saved;
		}
		initTuneSource();
	}

	let resizeTimer;
	window.addEventListener('resize', () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(render, 150);
	});

	$('#output')?.addEventListener('click', (e) => {
		const el = e.target.closest('.card[data-i], .col-hit');
		if (!el || noteOnly()) {
			return;
		}
		const i = Number(el.dataset.i);
		const all = state.index.get(state.notes[i].midi);
		if (all.length < 2) {
			return;
		}
		const current = all.indexOf(state.result[i]);
		// Lock every other note to its current button, so the click changes this card only.
		state.result.forEach((choice, k) => {
			if (choice && k !== i && !state.overrides.has(k)) {
				state.locked.set(k, state.index.get(state.notes[k].midi).indexOf(choice));
			}
		});
		state.overrides.set(i, (current + 1) % all.length);
		saveChoices();
		render();
		const again = document.querySelector(`.card[data-i="${i}"]`);
		if (again) {
			highlight(again.dataset.btn, again.dataset.dir, true);
			if (state.sound) {
				audio.play(Number(again.dataset.midi));
			}
		}
	});

	if (PAGE !== 'library' && PAGE !== 'contact') {
		initTabEvents();
	}

	const theme = store.get('theme', 'light');
	document.documentElement.dataset.theme = theme;
	($(`input[name="theme"][value="${theme}"]`) || $('input[name="theme"]')).checked = true;
	document.querySelectorAll('input[name="theme"]').forEach((radio) =>
		radio.addEventListener('change', (e) => {
			document.documentElement.dataset.theme = e.target.value;
			store.set('theme', e.target.value);
		})
	);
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
	const isOpen = () => panel.classList.contains('open');
	const setOpen = (open) => {
		if (open === isOpen()) {
			return;
		}
		panel.classList.toggle('open', open);
		document.body.classList.toggle('settings-open', open);
		panel.inert = !open;
		toggle.setAttribute('aria-expanded', String(open));
		(open ? $('#settings-close') : toggle).focus({ preventScroll: true });
	};
	toggle.addEventListener('click', () => setOpen(!isOpen()));
	$('#settings-close').addEventListener('click', () => setOpen(false));
	document.addEventListener('click', (e) => {
		if (isOpen() && !panel.contains(e.target) && !toggle.contains(e.target)) {
			setOpen(false);
		}
	});
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			setOpen(false);
		}
	});

	const about = $('#about');
	$('#about-toggle').addEventListener('click', () => {
		setOpen(false);
		about.showModal();
	});
	about.addEventListener('click', (e) => {
		if (e.target === about) {
			about.close();
		}
	});

	initPin();
	render();
}

function initTabEvents() {
	playOnHover(
		$('#output'),
		'.card[data-midi]',
		(el) => el.dataset.btn && highlight(el.dataset.btn, el.dataset.dir, true),
		(el) => el.dataset.btn && highlight(el.dataset.btn, el.dataset.dir, false)
	);
	playOnHover($('#keyboard'), '.k-half', (el) => el.classList.add('active'), (el) => el.classList.remove('active'));
}

function initPin() {
	const wrap = $('.keyboard-wrap');
	if (!wrap) {
		return;
	}
	const button = $('#pin-keyboard');
	const reserveSpace = () => {
		document.body.style.paddingBottom = wrap.classList.contains('pinned') && wrap.offsetHeight ? `${wrap.offsetHeight + 24}px` : '';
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
