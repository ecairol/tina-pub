import * as audio from './audio.js';
import { parseABC } from '../music/abc.js';
import { transposeTune } from '../music/transpose.js';
import { STYLES, buildIndex, solve } from '../music/fingering.js';
import { state, noteOnly, currentStyle, currentTranspose } from '../core/state.js';
import { $, textEl } from '../core/dom.js';
import { renderTune } from './notation.js';
import { choiceKey, loadChoices, saveChoices, fixedChoice } from './choices.js';
import { highlight } from './player.js';
import { render } from './render.js';

const keyLabel = (key) => key.replace(/^([A-G])#/, '$1♯').replace(/^([A-G])b/, '$1♭');

// The tab of one tune or scale: parse the ABC, pick a button for each note, and draw the cards.
// Returns the tune and whether its title changed.
export function renderTab(abc, titlePrefix = '') {
	const tune = parseABC(abc);
	const isNew = Boolean(state.tune) && (tune.title || 'Untitled') !== state.title;
	state.tune = tune;
	state.title = tune.title || 'Untitled';
	state.transpose = currentTranspose();
	transposeTune(tune, state.transpose);
	const style = STYLES[currentStyle()];
	state.index = buildIndex(state.buttons, style);
	state.notes = tune.notes;
	if (choiceKey() !== state.choiceKey) {
		loadChoices();
	}
	state.result = solve(tune.notes, state.index, style, fixedChoice);

	const missing = state.result.filter((r) => r === null).length;
	$('#tune-title').textContent = state.title.slice(titlePrefix.length);
	const rest = [tune.meter && `Meter: ${tune.meter}`, `${tune.notes.length} notes`, missing && `${missing} not playable`].filter(Boolean).join(' · ');
	const meta = $('#tune-meta');
	meta.replaceChildren();
	if (tune.key) {
		meta.append(textEl('strong', 'meta-key', `Key: ${keyLabel(tune.key)}${tune.fromKey ? ` (from ${keyLabel(tune.fromKey)})` : ''}`), ' · ');
	}
	meta.append(rest);
	const fingering = $(`input[name="fingering"][value="${currentStyle()}"]`);
	if (fingering) {
		fingering.checked = true;
	}
	$('#output').innerHTML = tune.notes.length ? renderTune(tune) : '<p class="empty">Paste ABC notation to see the tablature.</p>';
	return { tune, isNew };
}

// A click on a card, or anywhere in its column, moves the note to the next button that plays it.
function cycleNote(e) {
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
}

export function initTab() {
	$('#output').addEventListener('click', cycleNote);
}
