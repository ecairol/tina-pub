import * as audio from './audio.js';
import { renderShell } from './shell.js';
import { initSubscribe } from './forms.js';
import { initIntro } from './intro.js';
import { render } from './render.js';
import { clearChoices, forgetChoices } from './choices.js';
import { player, stopAll, stopPlayback, updateStopAll, updateSoundHint, enableAudio, preloadSamples, playOnHover, highlight } from './player.js';
import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { page, definePage } from '../core/page.js';
import { $ } from '../core/dom.js';

// Starts a page: the shared header, Settings, About and keyboard, then the page's own init and first render.
export function start(hooks) {
	definePage(hooks);
	renderShell(page.id);
	initSubscribe();
	initSettings();
	initAbout();
	initStop();
	if (page.tab) {
		initKeyboard();
	}
	page.init?.();
	let resizeTimer;
	window.addEventListener('resize', () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(render, 150);
	});
	render();
	initIntro();
}

// A radio group saved in the store. onChange runs after the save.
function bindRadios(name, value, onChange) {
	const radios = document.querySelectorAll(`input[name="${name}"]`);
	const match = document.querySelector(`input[name="${name}"][value="${value}"]`) || radios[0];
	if (match) {
		match.checked = true;
	}
	radios.forEach((radio) => radio.addEventListener('change', (e) => onChange(e.target.value)));
}

function initSettings() {
	$('#sound').checked = state.sound;
	updateSoundHint();
	$('#sound').addEventListener('change', (e) => {
		state.sound = e.target.checked;
		store.set('sound', state.sound);
		enableAudio();
		updateSoundHint();
	});
	document.addEventListener('pointerdown', enableAudio);
	document.addEventListener('keydown', enableAudio);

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

	const theme = store.get('theme', 'light');
	document.documentElement.dataset.theme = theme;
	bindRadios('theme', theme, (value) => {
		document.documentElement.dataset.theme = value;
		store.set('theme', value);
	});
	audio.setInstrument(state.instrument);
	bindRadios('instrument', state.instrument, (value) => {
		state.instrument = value;
		store.set('instrument', value);
		audio.setInstrument(value);
		preloadSamples();
		if (state.sound) {
			audio.play(72);
		}
	});
	bindRadios('dir-style', state.dirStyle, (value) => {
		state.dirStyle = value;
		store.set('dirStyle', value);
		render();
	});
	bindRadios('palette', state.palette, (value) => {
		state.palette = value;
		store.set('palette', value);
		render();
	});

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
	$('#about-toggle').addEventListener('click', () => setOpen(false));
}

function initAbout() {
	const about = $('#about');
	$('#about-toggle').addEventListener('click', () => about.showModal());
	about.addEventListener('click', (e) => {
		if (e.target === about) {
			about.close();
		}
	});
}

// Escape and the floating Stop button stop all playback on every page.
function initStop() {
	$('#stop-all').addEventListener('click', stopAll);
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			stopAll();
		}
	});
	let frame;
	const queueCheck = () => {
		if (player.active && !frame) {
			frame = requestAnimationFrame(() => {
				frame = null;
				updateStopAll();
			});
		}
	};
	window.addEventListener('scroll', queueCheck, { passive: true });
	window.addEventListener('resize', queueCheck);
}

// Hover sound on the cards and the keyboard diagram, and the Pin toggle.
function initKeyboard() {
	playOnHover(
		$('#output'),
		'.card[data-midi]',
		(el) => el.dataset.btn && highlight(el.dataset.btn, el.dataset.dir, true),
		(el) => el.dataset.btn && highlight(el.dataset.btn, el.dataset.dir, false)
	);
	playOnHover($('#keyboard'), '.k-half', (el) => el.classList.add('active'), (el) => el.classList.remove('active'));
	$('#reset-choices')?.addEventListener('click', () => {
		forgetChoices();
		render();
	});

	const wrap = $('.keyboard-wrap');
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
