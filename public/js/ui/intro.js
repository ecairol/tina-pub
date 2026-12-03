import { cardBody } from './notation.js';
import { player } from './player.js';
import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { page } from '../core/page.js';
import { $ } from '../core/dom.js';

// Tells other players about "Only the notes". Understood hides it for good; any other close hides it for this session.
const SEEN_KEY = 'notationIntro';
const DELAY = 5000;
const PAGES = new Set(['scales', 'chords', 'tunes']);

const C5 = { letter: 'C', acc: '', octave: 5 };
const D5 = { letter: 'D', acc: '', octave: 5 };

const OPTIONS = [
	{ value: 'symbols', label: 'Symbols' },
	{ value: 'arrows', label: 'Arrows' },
	{ value: 'none', label: 'Only the notes' },
];

const CLOSE_ICON =
	'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

const sample = (style) =>
	[
		[C5, 'push'],
		[D5, 'pull'],
	]
		.map(([name, dir]) => `<span class="card">${cardBody(name, 1, false, 'R', dir, style)}</span>`)
		.join('');

function introHtml() {
	const options = OPTIONS.map(
		(o) => `<label class="intro-option">
			<span class="intro-cards" aria-hidden="true">${sample(o.value)}</span>
			<span class="intro-name"><input type="radio" name="intro-style" value="${o.value}"> ${o.label}</span>
		</label>`
	).join('');
	return `<dialog id="notation-intro" class="about intro" aria-labelledby="intro-title" aria-describedby="intro-text">
		<form method="dialog" class="about-close-form"><button class="about-close" aria-label="Close">${CLOSE_ICON}</button></form>
		<h2 id="intro-title">Not a concertina player?</h2>
		<p id="intro-text">Tina Pub is made for concertina players; however, it is also useful for any other instrument. Each note shows the hand, the finger and the bellows direction. If you play another instrument, pick <strong>Only the notes</strong>.</p>
		<fieldset class="intro-options">
			<legend>Notation</legend>
			${options}
		</fieldset>
		<p class="intro-tip">You can change this later in <a href="#settings-panel" class="intro-settings">Settings</a>.</p>
		<form method="dialog"><button class="load-btn" value="understood">Understood</button></form>
	</dialog>`;
}

function seen() {
	try {
		return store.get(SEEN_KEY, false) || Boolean(sessionStorage.getItem(`concertina:${SEEN_KEY}`));
	} catch {
		return true;
	}
}

function markSeen(understood) {
	if (understood) {
		store.set(SEEN_KEY, true);
		return;
	}
	try {
		sessionStorage.setItem(`concertina:${SEEN_KEY}`, '1');
	} catch {}
}

// Waits while the learner plays or another panel is open, so the note never interrupts.
const busy = () => player.active || document.querySelector('dialog[open]') || document.body.classList.contains('settings-open');

export function initIntro() {
	if (!PAGES.has(page.id) || seen()) {
		return;
	}
	document.body.insertAdjacentHTML('beforeend', introHtml());
	const dialog = $('#notation-intro');
	dialog.querySelectorAll('input[name="intro-style"]').forEach((radio) =>
		radio.addEventListener('change', () => {
			const setting = document.querySelector(`input[name="dir-style"][value="${radio.value}"]`);
			setting.checked = true;
			setting.dispatchEvent(new Event('change'));
		})
	);
	dialog.addEventListener('click', (e) => {
		if (e.target === dialog) {
			dialog.close();
		}
	});
	dialog.querySelector('.intro-settings').addEventListener('click', (e) => {
		e.preventDefault();
		// The document click handler closes Settings on any click outside the panel.
		e.stopPropagation();
		dialog.close();
		$('#settings-toggle').click();
	});
	dialog.addEventListener('close', () => {
		markSeen(dialog.returnValue === 'understood');
		dialog.remove();
	});
	const open = () => {
		if (busy()) {
			setTimeout(open, DELAY);
			return;
		}
		const current = dialog.querySelector(`input[name="intro-style"][value="${state.dirStyle}"]`);
		if (current) {
			current.checked = true;
		}
		dialog.showModal();
		(current || dialog.querySelector('input')).focus();
	};
	setTimeout(open, DELAY);
}
