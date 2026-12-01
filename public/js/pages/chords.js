import * as audio from '../ui/audio.js';
import { METERS, DEFAULT_METER, meterOrDefault, countInBeats, chordBar } from '../music/meter.js';
import { SCALES, DEFAULT_SCALE } from '../music/scales.js';
import { keyChords, chordVoicings, openChord, octaveChord, defaultPick, voicingKey } from '../music/chords.js';
import { fingerOf, isReach } from '../music/fingering.js';
import { packRows } from '../music/measures.js';
import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { $ } from '../core/dom.js';
import { start } from '../ui/app.js';
import { render } from '../ui/render.js';
import { ICONS, CARD, MEASURE_EXTRA, cardBody, fingerTitle, gutterHtml, gutterWidth, joinClass, laneLines, laneOf } from '../ui/notation.js';
import { player, initPlayControls, stopPlayback, setActive, playStep, lightUp, clearPlayHighlight, updateSoundHint, setTempoUnit, playOnHover, highlight } from '../ui/player.js';
import { groupedKeyOptions, selectValue } from '../ui/keys.js';
import { initStar, updateStar, savedEntry } from '../ui/library.js';

const CHORD_MIN = 190;
const CHORD_GAP = 20;
const chordWidth = (chord) => Math.max((chord.voicing?.notes.length || 0) * (CARD + 4), CHORD_MIN) + MEASURE_EXTRA;

const currentMeter = () => meterOrDefault($('#chord-meter').value);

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
	const gutter = gutterHtml();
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
	updateStar();
}

const SET_LABELS = { main: 'Main 3', all: 'All major and minor' };
const VOICING_LABELS = { open: 'Without thirds', full: 'Full chords' };

// The chords of a key as a library entry. The key names it; My chords, the voicings and the playback settings are its setup.
function chordsEntry() {
	const key = $('#chord-key').value;
	const label = SCALES.find((s) => s.id === key)?.label || key;
	const names = new Set([...state.chords, ...state.list].map((c) => c.name));
	const picks = Object.fromEntries(Object.entries(state.chordPicks).filter(([name]) => names.has(name)));
	return {
		kind: 'chords',
		id: `chords:${key}`,
		title: `Chords in ${label}`,
		meta: [SET_LABELS[$('#chord-set').value], VOICING_LABELS[chordVoicing()], state.list.length ? `My chords: ${state.list.map((c) => c.name).join(' ')}` : '', $('#chord-meter').value, `${$('#tempo').value} BPM`]
			.filter(Boolean)
			.join(' · '),
		key,
		set: $('#chord-set').value,
		voicing: chordVoicing(),
		playStyle: $('#chord-style').value,
		meter: $('#chord-meter').value,
		tempo: Number($('#tempo').value),
		list: state.chordList,
		picks,
	};
}

// A chord set opened from My library: its key, My chords, voicings and playback settings.
function openSavedChords() {
	const entry = savedEntry('chords');
	if (!entry) {
		return;
	}
	store.set('chordKey', entry.key);
	store.set('chordSet', entry.set);
	store.set('chordStyle', entry.playStyle);
	store.set('chordMeter', entry.meter);
	store.set('chordTempo', entry.tempo);
	state.chordVoicings[entry.key] = entry.voicing;
	store.set('chordVoicings', state.chordVoicings);
	state.chordList = entry.list || [];
	store.set('chordList', state.chordList);
	Object.assign(state.chordPicks, entry.picks);
	store.set('chordPicks', state.chordPicks);
}

function saveChordList() {
	store.set('chordList', state.chordList);
	if (player.button?.id === 'play-list') {
		stopPlayback();
	}
	renderChordList();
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
}

start({
	tab: true,
	init() {
		openSavedChords();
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
		$('#tempo').addEventListener('change', updateStar);
		initStar(chordsEntry);
		document.querySelector('main').addEventListener('click', onChordClick);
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
	},
	render: renderChords,
	// Only My chords plays as a sequence. Each chord fills one bar of the meter.
	steps() {
		const arpeggio = $('#chord-style').value === 'arpeggio';
		const meter = currentMeter();
		return state.list.flatMap((_, k) => chordSteps(`l${k}`, meter, arpeggio));
	},
	countIn: () => countInBeats(currentMeter()),
});
