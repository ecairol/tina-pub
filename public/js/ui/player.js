import * as audio from './audio.js';
import { meterInfo, meterOrDefault, beatLabel, accent } from '../music/meter.js';
import { buildMeasures, playOrder } from '../music/measures.js';
import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { page } from '../core/page.js';
import { $ } from '../core/dom.js';

// Playback, the count-in, Stop, and sound on hover.
// A step sounds one note or one chord for a number of beats and lights up its cards.
export const player = { timer: null, index: 0, steps: [], button: null, active: false, flashTimer: null, loop: false };

const tempo = () => Number($('#tempo').value || 80);

export function highlight(id, dir, on) {
	document.querySelectorAll(`.key[data-btn="${id}"]`).forEach((el) => el.classList.toggle(`hl-${dir}`, on));
}

export function clearPlayHighlight() {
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

export function stopPlayback() {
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
	player.loop = false;
	setActive(false);
}

export function stopAll() {
	clearTimeout(player.flashTimer);
	stopPlayback();
}

export function setActive(on) {
	player.active = on;
	document.body.classList.toggle('is-playing', on);
	updateStopAll();
}

// The floating Stop shows only while the pressed Play button is not fully on screen.
export function updateStopAll() {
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

export function lightUp(select) {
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

export function playStep() {
	clearPlayHighlight();
	if (player.index >= player.steps.length && player.loop && player.steps.length) {
		player.index = 0;
	}
	const step = player.steps[player.index];
	if (!step) {
		stopPlayback();
		return;
	}
	const seconds = (step.beats * 60) / tempo();
	lightUp(step.select);
	audio.playChord(step.midis, Math.max(seconds * 0.92, 0.08), step.level);
	player.index++;
	player.timer = setTimeout(playStep, seconds * 1000);
}

const isPlaying = () => player.button?.getAttribute('aria-pressed') === 'true';

async function startPlayback(button = $('#play')) {
	stopPlayback();
	clearTimeout(player.flashTimer);
	player.button = button;
	player.loop = Boolean(page.loop?.());
	setActive(true);
	setPlayButton(true, 'Loading…');
	await audio.unlock();
	updateSoundHint();
	player.steps = page.steps();
	await audio.preload(new Set(player.steps.flatMap((s) => s.midis)));
	if (!isPlaying()) {
		return;
	}
	setPlayButton(true, 'Stop');
	if (!$('#skip-countdown')?.checked && !(await countIn(page.countIn()))) {
		return;
	}
	player.index = 0;
	playStep();
}

// Counts down at the current tempo. Resolves false if the player stops during the count.
function countIn(beats) {
	const beat = 60000 / tempo();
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

// The steps of a parsed tune, in play order, with the accents of its meter.
export function tuneSteps(tune) {
	const meter = meterOrDefault(tune.meter);
	const accents = Boolean(meterInfo(tune.meter));
	const measures = buildMeasures(tune.lines.flat());
	const steps = [];
	playOrder(measures).forEach((m, k) => {
		const length = m.items.reduce((sum, item) => sum + item.dur * tune.unit, 0);
		// A short measure that opens a section is a pickup, so its notes end on the bar line.
		let pos = (k === 0 || m.repStart) && length < meter.bar - 1e-6 ? meter.bar - length : 0;
		for (const item of m.items) {
			steps.push({
				midis: item.type === 'note' ? [item.midi] : [],
				beats: (item.dur * tune.unit) / meter.beat,
				select: item.type === 'note' ? `.card[data-i="${item.idx}"]` : null,
				level: accents ? accent(pos, meter) : 1,
			});
			pos += item.dur * tune.unit;
		}
	});
	return steps;
}

export const setTempoUnit = (m) => ($('#tempo-unit').textContent = `BPM (${beatLabel(m)})`);

// The hint shows only after a mouse hover finds the sound still locked, and hides once sound works.
export function updateSoundHint() {
	if (!state.sound || audio.isReady()) {
		document.body.classList.remove('audio-locked');
	}
}

export function preloadSamples() {
	if (state.sound && audio.isReady()) {
		audio.preload(new Set(state.buttons.flatMap((b) => [b.pushMidi, b.pullMidi])));
	}
}

export function enableAudio() {
	if (state.sound) {
		audio.unlock().then(() => {
			updateSoundHint();
			preloadSamples();
		});
	}
}

export function playOnHover(container, selector, onEnter, onLeave) {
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

export function initPlayControls(tempoKey, defaultTempo = 80) {
	$('#tempo').value = String(store.get(tempoKey, defaultTempo));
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
	$('#skip-countdown').checked = store.get('skipCountdown', false);
	$('#skip-countdown').addEventListener('change', (e) => store.set('skipCountdown', e.target.checked));
}
