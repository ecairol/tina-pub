import * as audio from '../ui/audio.js';
import { METERS, DEFAULT_METER, meterOrDefault, countInBeats, chordBar } from '../music/meter.js';
import { SCALES, DEFAULT_SCALE } from '../music/scales.js';
import { keyChords, chordVoicings, openChord, octaveChord, defaultPick, voicingKey } from '../music/chords.js';
import { fingerOf, isReach } from '../music/fingering.js';
import { packRows } from '../music/measures.js';
import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { $, esc } from '../core/dom.js';
import { start } from '../ui/app.js';
import { render } from '../ui/render.js';
import { ICONS, CARD, MEASURE_EXTRA, cardBody, fingerTitle, gutterHtml, gutterWidth, joinClass, laneLines, laneOf } from '../ui/notation.js';
import { player, initPlayControls, stopPlayback, setActive, playStep, lightUp, clearPlayHighlight, updateSoundHint, setTempoUnit, playOnHover, highlight } from '../ui/player.js';
import { groupedKeyOptions, selectValue } from '../ui/keys.js';
import { initStar, updateStar, savedEntry, readLibrary } from '../ui/library.js';

// The page has two parts. On the left, the chords of a key to explore: switch Full chords and
// Without thirds, and try other voicings with ↻. On the right, the progression: each chord stays
// exactly as the learner added it, with its notes and its voicing.

const CHORD_MIN = 190;
const CHORD_GAP = 20;
const chordWidth = (chord) => Math.max((chord.voicing?.notes.length || 0) * (CARD + 4), CHORD_MIN) + MEASURE_EXTRA;

const currentMeter = () => meterOrDefault($('#chord-meter').value);

// A progression item: { raw: the chord of the key, mode: 'open' | 'full', pick: the voicing key of its buttons }.
// Saved progressions from before items had a mode turn their plain chords into items.
const progression = store.get('progression', null) || { id: null, items: store.get('chordList', []).map((raw) => ({ raw, mode: 'open', pick: null })) };
let voicedList = [];

const saveProgression = () => store.set('progression', progression);

function buttonPitch(name) {
	const m = name.match(/^([A-G])([#b]?)(\d)$/);
	return { letter: m[1], acc: { '#': '♯', b: '♭' }[m[2]] || '', octave: m[3] };
}

// kind "key": a chord to explore, with ↻ and +. kind "list": a chord of the progression, with × only.
function chordHtml(chord, ref, kind) {
	const explore = kind === 'key';
	const total = chord.voicings.length;
	const name = esc(chord.name);
	const next = explore && total > 1 ? `<button type="button" class="chord-next" data-chord="${ref}" title="Another way to play ${name}">${ICONS.cycle} ${(chord.pick % total) + 1}/${total}</button>` : '';
	const roman = explore ? `<span class="chord-roman">${esc(chord.roman)}</span>` : '';
	const edit = explore
		? `<button type="button" class="chord-add" data-chord="${ref}" aria-label="Add ${name} to the progression" title="Add to the progression">${ICONS.plus}</button>`
		: `<button type="button" class="chord-remove" data-chord="${ref}" aria-label="Remove ${name} from the progression" title="Remove">${ICONS.cross}</button>`;
	const title = chord.octaves ? ` title="The root note in octaves. The concertina has no better way to play this chord."` : chord.open ? ` title="Root and fifth, no third"` : '';
	const head = `<div class="chord-head"><span class="chord-name"${title}>${name}</span>${roman}${next}
		<span class="chord-actions">${edit}<button type="button" class="chord-play" data-chord="${ref}" aria-label="Play ${name}">${ICONS.play}</button></span></div>`;
	const lanes = laneLines();
	if (!chord.voicing) {
		return `<div class="measure chord" data-chord="${ref}" style="grid-template-columns:${CHORD_MIN}px">${head}${lanes}
			<div class="cell cell-rest" style="grid-column:1;grid-row:1/-1"><span class="rest-mark">No way to play this chord in one direction</span></div></div>`;
	}
	const notes = chord.voicing.notes;
	const clickable = explore && total > 1 ? ' clickable' : '';
	const sameRow = (a, b) => Boolean(a && b && a.button.row === b.button.row && a.dir === b.dir);
	const cells = notes
		.map((n, k) => {
			const join = joinClass(sameRow(notes[k - 1], n), sameRow(n, notes[k + 1]));
			const pitch = buttonPitch(n.dir === 'push' ? n.button.push : n.button.pull);
			const title = fingerTitle(n.button.side, n.finger, n.reach, n.dir);
			return `<div class="cell" style="grid-column:${k + 1};grid-row:${laneOf(n.button.row)}">
				<span class="card${join}${clickable}" data-chord="${ref}" data-n="${k}" data-btn="${n.button.id}" data-dir="${n.dir}" data-midi="${n.midi}" title="${title}">
					${cardBody(pitch, n.finger, n.reach, n.button.side, n.dir)}
				</span></div>`;
		})
		.join('');
	const cols = `repeat(${notes.length}, ${CARD + 4}px)`;
	return `<div class="measure chord" data-chord="${ref}" style="grid-template-columns:${cols};min-width:${CHORD_MIN + MEASURE_EXTRA}px">${head}${lanes}${cells}</div>`;
}

// Full chords or root and fifth only, saved per key.
const chordVoicing = () => state.chordVoicings[$('#chord-key').value] || 'open';

// Turns a chord of the key into a playable chord. pickFor(chord) names the voicing to use, if any.
function voiceChord(raw, mode, pickFor) {
	const reach = (b) => isReach(b, state.buttons);
	let chord = raw.quality === 'dim' ? octaveChord(raw) : mode === 'open' ? openChord(raw) : raw;
	let voicings = chordVoicings(chord, state.buttons, fingerOf, reach);
	if (!voicings.length && !chord.octaves) {
		chord = octaveChord(raw);
		voicings = chordVoicings(chord, state.buttons, fingerOf, reach);
	}
	// The saved choice names its buttons, so it survives a change of system when the buttons still fit.
	const saved = voicings.findIndex((v) => voicingKey(v.notes) === pickFor(chord));
	const pick = saved >= 0 ? saved : defaultPick(chord, voicings);
	return { ...chord, raw, voicings, pick, voicing: voicings.length ? voicings[pick % voicings.length] : null };
}

const voiceExplored = (raw) => voiceChord(raw, chordVoicing(), (chord) => state.chordPicks[chord.name]);
const voiceItem = (item) => voiceChord(item.raw, item.mode, () => item.pick);

// Refs: "k3" is the fourth chord of the key, "l3" is the fourth chord of the progression.
function chordByRef(ref) {
	return (ref[0] === 'l' ? voicedList : state.chords)[Number(ref.slice(1))];
}

function chordRowsHtml(container, chords, prefix, kind) {
	const items = chords.map((chord, k) => ({ chord, ref: `${prefix}${k}` }));
	const rows = packRows([items], container.clientWidth - gutterWidth(container), (item) => chordWidth(item.chord), CHORD_GAP);
	const gutter = gutterHtml();
	return rows
		.map((row) => `<div class="system chord-system">${gutter}<div class="measures">${row.map((item) => chordHtml(item.chord, item.ref, kind)).join('')}</div></div>`)
		.join('');
}

function renderChords() {
	const scale = SCALES.find((s) => s.id === $('#chord-key').value) || SCALES.find((s) => s.id === DEFAULT_SCALE);
	state.chords = keyChords(scale.key, $('#chord-set').value).map(voiceExplored);
	state.title = `Chords in ${scale.label}`;
	$('#tune-meta').textContent = `${state.chords.length} chords · ${state.chords.map((c) => c.roman).join(' ')}`;
	$(`input[name="chord-voicing"][value="${chordVoicing()}"]`).checked = true;
	$('#output').innerHTML = chordRowsHtml($('#output'), state.chords, 'k', 'key');
	renderProgression();
}

const progressionName = () => voicedList.map((c) => c.name).join(' ');

function renderProgression() {
	voicedList = progression.items.map(voiceItem);
	const empty = !voicedList.length;
	$('#list-meta').textContent = progressionName();
	$('#play-list').disabled = empty;
	$('#new-progression').hidden = empty;
	$('#chord-list').innerHTML = empty
		? `<p class="empty">Click <span class="chord-sample" role="img" aria-label="plus">${ICONS.plus}</span> on a chord to add it here, the way you see it. Build a progression, for example G C G D, and play it.</p>`
		: chordRowsHtml($('#chord-list'), voicedList, 'l', 'list');
	updateStar();
}

function changeProgression(change) {
	change(progression.items);
	if (!progression.items.length) {
		progression.id = null;
	}
	saveProgression();
	if (player.button?.id === 'play-list') {
		stopPlayback();
	}
	renderProgression();
}

// Adds a chord the way it shows now: its notes (full or without thirds) and its voicing.
function addChord(chord) {
	const mode = chord.open ? 'open' : 'full';
	changeProgression((items) => items.push({ raw: chord.raw, mode, pick: chord.voicing ? voicingKey(chord.voicing.notes) : null }));
}

// One bar of a chord: struck together on each beat, or as an arpeggio.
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

// The ▶ of one chord: one bar of the arpeggio, or one strike of the chord.
async function flashChord(ref) {
	const voicing = chordByRef(ref)?.voicing;
	if (!voicing) {
		return;
	}
	stopPlayback();
	clearTimeout(player.flashTimer);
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
	clearTimeout(player.flashTimer);
	player.flashTimer = setTimeout(clearPlayHighlight, 1400);
}

function onChordClick(e) {
	const target = e.target.closest('.chord-play, .chord-next, .chord-add, .chord-remove, .card[data-chord]');
	if (!target) {
		return;
	}
	const ref = target.dataset.chord;
	const chord = chordByRef(ref);
	if (target.matches('.chord-add')) {
		addChord(chord);
		$(`.chord-add[data-chord="${ref}"]`)?.classList.add('added');
		setTimeout(() => $(`.chord-add[data-chord="${ref}"]`)?.classList.remove('added'), 900);
		return;
	}
	if (target.matches('.chord-remove')) {
		changeProgression((items) => items.splice(Number(ref.slice(1)), 1));
		return;
	}
	// Only the chords to explore change voicing. A chord in the progression keeps the one it was added with.
	if (ref[0] === 'k' && !target.matches('.chord-play') && chord.voicings.length > 1) {
		state.chordPicks[chord.name] = voicingKey(chord.voicings[(chord.pick + 1) % chord.voicings.length].notes);
		store.set('chordPicks', state.chordPicks);
		render();
	}
	flashChord(ref);
}

const STYLE_LABELS = { block: 'Together', arpeggio: 'Arpeggio' };

// The progression as a library entry. It keeps its id while the learner edits it, so My library
// always holds its latest chords. An empty progression has nothing to save.
function progressionEntry() {
	if (!progression.items.length) {
		return null;
	}
	if (!progression.id) {
		progression.id = `progression:${Date.now().toString(36)}`;
		saveProgression();
	}
	const count = progression.items.length;
	return {
		kind: 'progression',
		id: progression.id,
		title: progressionName(),
		meta: [count === 1 ? '1 chord' : `${count} chords`, STYLE_LABELS[$('#chord-style').value], $('#chord-meter').value, `${$('#tempo').value} BPM`, $('#loop').checked && 'Loop']
			.filter(Boolean)
			.join(' · '),
		items: progression.items,
		playStyle: $('#chord-style').value,
		loop: $('#loop').checked,
		meter: $('#chord-meter').value,
		tempo: Number($('#tempo').value),
	};
}

// A progression opened from My library becomes the progression on the page.
function openSavedProgression() {
	const entry = savedEntry('progression');
	if (!entry) {
		return;
	}
	progression.id = entry.id;
	progression.items = entry.items || [];
	saveProgression();
	store.set('chordStyle', entry.playStyle);
	store.set('chordMeter', entry.meter);
	store.set('chordTempo', entry.tempo);
	store.set('chordLoop', Boolean(entry.loop));
}

// Starts an empty progression. A progression that is not in My library would be lost, so that takes a second click.
function initNewProgression() {
	const button = $('#new-progression');
	let timer;
	const reset = () => {
		button.dataset.confirm = 'false';
		button.textContent = 'New progression';
	};
	button.addEventListener('click', () => {
		const saved = readLibrary().some((x) => x.id === progression.id);
		if (!saved && button.dataset.confirm !== 'true') {
			button.dataset.confirm = 'true';
			button.textContent = 'This one is not in My library. Click again to start a new one.';
			timer = setTimeout(reset, 4000);
			return;
		}
		clearTimeout(timer);
		reset();
		changeProgression((items) => items.splice(0));
	});
}

start({
	tab: true,
	init() {
		openSavedProgression();
		$('#chord-key').innerHTML = groupedKeyOptions();
		selectValue($('#chord-key'), store.get('chordKey', DEFAULT_SCALE), DEFAULT_SCALE);
		$('#chord-set').value = store.get('chordSet', 'all');
		$('#chord-style').value = store.get('chordStyle', 'block');
		$('#chord-meter').innerHTML = METERS.map((m) => `<option value="${m.id}">${m.label}</option>`).join('');
		selectValue($('#chord-meter'), store.get('chordMeter', DEFAULT_METER), DEFAULT_METER);
		setTempoUnit(currentMeter());
		$('#chord-meter').addEventListener('change', () => {
			store.set('chordMeter', $('#chord-meter').value);
			setTempoUnit(currentMeter());
			stopPlayback();
			updateStar();
		});
		$('#chord-style').addEventListener('change', () => {
			store.set('chordStyle', $('#chord-style').value);
			stopPlayback();
			updateStar();
		});
		for (const id of ['#chord-key', '#chord-set']) {
			$(id).addEventListener('change', () => {
				store.set('chordKey', $('#chord-key').value);
				store.set('chordSet', $('#chord-set').value);
				stopPlayback();
				render();
			});
		}
		initPlayControls('chordTempo');
		$('#tempo').addEventListener('change', updateStar);
		initStar(progressionEntry);
		document.querySelector('main').addEventListener('click', onChordClick);
		initNewProgression();
		$('#loop').checked = store.get('chordLoop', false);
		$('#loop').addEventListener('change', (e) => {
			store.set('chordLoop', e.target.checked);
			if (player.button?.id === 'play-list') {
				player.loop = e.target.checked;
			}
			updateStar();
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
	},
	render: renderChords,
	// The progression plays as a sequence. Each chord fills one bar of the meter.
	steps() {
		const arpeggio = $('#chord-style').value === 'arpeggio';
		const meter = currentMeter();
		return voicedList.flatMap((_, k) => chordSteps(`l${k}`, meter, arpeggio));
	},
	countIn: () => countInBeats(currentMeter()),
	loop: () => $('#loop').checked,
});
