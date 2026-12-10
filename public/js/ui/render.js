import { SYSTEMS, buildButtons, systemRows } from '../music/layouts.js';
import { state, noteOnly } from '../core/state.js';
import { page } from '../core/page.js';
import { $ } from '../core/dom.js';
import { ARROWS, SYMBOLS, renderKeyboard } from './notation.js';
import { preloadSamples } from './player.js';

// Draws the current page. Settings changes and clicks call it again.
export function render() {
	state.buttons = buildButtons(SYSTEMS[state.system]);
	document.body.dataset.palette = state.palette;
	if (!page.tab) {
		page.render();
		return;
	}
	const words = state.dirStyle === 'words';
	const marks = state.dirStyle === 'symbols' ? SYMBOLS : ARROWS;
	$('#legend-push').innerHTML = words ? 'PUSH = close' : `${marks.push} close (push)`;
	$('#legend-pull').innerHTML = words ? 'PULL = open' : `${marks.pull} open (pull)`;
	document.body.classList.toggle('no-concertina', noteOnly());
	document.body.classList.toggle('four-rows', systemRows(SYSTEMS[state.system]).length === 4);
	page.render();
	$('#keyboard').innerHTML = renderKeyboard(state.buttons);
	$('#keyboard-title').textContent = SYSTEMS[state.system].title;
	preloadSamples();
}
