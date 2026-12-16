import { parseABC } from '../music/abc.js';
import { SCALES, PATTERNS, scaleAbc } from '../music/scales.js';
import { state, currentStyle } from '../core/state.js';
import { store } from '../core/store.js';
import { $ } from '../core/dom.js';
import { start } from '../ui/app.js';
import { render } from '../ui/render.js';
import { renderTab, initTab } from '../ui/tab.js';
import { clearChoices, choicesOnScreen, restoreChoices, restoreStyle } from '../ui/choices.js';
import { initStar, updateStar, savedEntry } from '../ui/library.js';
import { initPlayControls, stopPlayback, tuneSteps } from '../ui/player.js';
import { groupedKeyOptions, selectValue } from '../ui/keys.js';

const START_SCALE = 'D-major';

// Use the first start octave where the instrument has every note of the scale.
function practiceAbc(buttons) {
	const playable = new Set(buttons.flatMap((b) => [b.pushMidi, b.pullMidi]));
	const args = [$('#scale').value, Number($('#octaves').value), $('#pattern').value];
	const loop = $('#loop').checked;
	for (const shift of [0, -1, 1]) {
		const abc = scaleAbc(...args, shift, loop);
		if (parseABC(abc).notes.every((n) => playable.has(n.midi))) {
			return abc;
		}
	}
	return scaleAbc(...args, 0, loop);
}

const STYLE_LABELS = { along: 'Along the rows', across: 'Across the rows' };

// The scale on screen as a library entry. The scale, pattern and octaves name it; the rest is its setup.
function scaleEntry() {
	if (!state.tune?.notes.length) {
		return null;
	}
	const scale = $('#scale').value;
	const pattern = $('#pattern').value;
	const octaves = Number($('#octaves').value);
	const label = SCALES.find((s) => s.id === scale)?.label || scale;
	const patternLabel = PATTERNS.find((p) => p.id === pattern)?.label.replace(/ \(.*/, '') || '';
	return {
		kind: 'scale',
		id: `scale:${scale}:${pattern}:${octaves}`,
		title: `${label} scale`,
		meta: [patternLabel, octaves === 1 ? '1 octave' : `${octaves} octaves`, STYLE_LABELS[currentStyle()], `${$('#tempo').value} BPM`, $('#loop').checked && 'Loop']
			.filter(Boolean)
			.join(' · '),
		scale,
		pattern,
		octaves,
		abcTitle: state.title,
		style: currentStyle(),
		tempo: Number($('#tempo').value),
		loop: $('#loop').checked,
		choices: choicesOnScreen(),
	};
}

// A scale opened from My library: its selects, tempo, fingering and moved notes.
function openSavedScale() {
	const entry = savedEntry('scale');
	if (!entry) {
		return;
	}
	store.set('practiceScale', entry.scale);
	store.set('practicePattern', entry.pattern);
	store.set('practiceOctaves', entry.octaves);
	store.set('practiceTempo', entry.tempo);
	store.set('practiceLoop', Boolean(entry.loop));
	restoreStyle(entry.abcTitle, entry.style);
	restoreChoices(entry.choices);
}

// The scale of a link such as /?scale=A-mixolydian.
function openLinkedScale() {
	const id = new URLSearchParams(location.search).get('scale')?.toLowerCase();
	const scale = SCALES.find((s) => s.id.toLowerCase() === id);
	if (scale) {
		store.set('practiceScale', scale.id);
	}
	return scale?.id;
}

start({
	tab: true,
	init() {
		openSavedScale();
		const linked = openLinkedScale();
		$('#scale').innerHTML = groupedKeyOptions();
		selectValue($('#scale'), linked || store.get('practiceScale', START_SCALE), START_SCALE);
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
		$('#scale').addEventListener('change', () => history.replaceState(null, '', `${location.pathname}?scale=${$('#scale').value}`));
		$('#loop').checked = store.get('practiceLoop', false);
		$('#loop').addEventListener('change', (e) => {
			store.set('practiceLoop', e.target.checked);
			stopPlayback();
			render();
		});
		initPlayControls('practiceTempo', 100);
		$('#tempo').addEventListener('change', updateStar);
		initTab();
		initStar(scaleEntry);
	},
	render() {
		// The scale name is the select in the title, so the heading shows only the rest.
		const label = SCALES.find((s) => s.id === $('#scale').value)?.label || '';
		renderTab(practiceAbc(state.buttons), label);
		updateStar();
	},
	steps: () => tuneSteps(state.tune),
	countIn: () => 3,
	loop: () => $('#loop').checked,
});
