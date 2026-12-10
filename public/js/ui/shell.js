import { SYMBOLS } from './notation.js';
import { SYSTEMS } from '../music/layouts.js';

const PAGES = [
	{ id: 'scales', href: '/', label: 'Scales' },
	{ id: 'chords', href: '/chords', label: 'Chords' },
	{ id: 'tunes', href: '/tunes', label: 'Tunes' },
	{ id: 'library', href: '/library', label: 'Library' },
];

const PINT_URL = 'https://ko-fi.com/tinapub';

const SYSTEM_OPTIONS = Object.entries(SYSTEMS)
	.map(([value, system]) => `<option value="${value}">${system.label}</option>`)
	.join('');

const GEAR_ICON =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';

const INFO_ICON =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';

const PINT_ICON =
	'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M6 6h11l-1.4 15H7.4z"/><path d="M6.4 10h10.2"/><path d="M8 6c0-2 1.6-3 3-2.5C12 2.6 14 2.6 15 4c1.4-.3 2.6.6 2.6 2"/></svg>';

const PIN_ICON =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';

function headerHtml(page) {
	const nav = PAGES.map((p) => `<a href="${p.href}"${p.id === page ? ' aria-current="page"' : ''}>${p.label}</a>`).join('');
	return `<div class="topbar-inner">
		<p class="logo"><a href="/" aria-label="Tina Pub, home"><span>Tina</span><span>Pub</span></a></p>
		<nav class="nav" aria-label="Pages">${nav}</nav>
		<span class="sound-hint">Click anywhere to enable sound</span>
		<button type="button" id="about-toggle" class="settings-toggle about-toggle" aria-haspopup="dialog" aria-controls="about">${INFO_ICON}<span>About</span></button>
		<div class="settings">
			<button type="button" id="settings-toggle" class="settings-toggle" aria-expanded="false" aria-controls="settings-panel">${GEAR_ICON}<span>Settings</span></button>
			<div class="settings-scrim" aria-hidden="true"></div>
			<div id="settings-panel" class="settings-panel" role="dialog" aria-labelledby="settings-title" inert>
				<div class="settings-head">
					<h2 id="settings-title">Settings</h2>
					<button type="button" id="settings-close" class="about-close" aria-label="Close settings"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
				</div>
				<fieldset>
					<legend>System</legend>
					<select id="system" class="system-select">${SYSTEM_OPTIONS}</select>
				</fieldset>
				<fieldset>
					<legend>Notation</legend>
					<label class="check"><input type="radio" name="dir-style" value="symbols"> <span>Symbols (<span class="sym-sample">${SYMBOLS.push}</span> push, <span class="sym-sample">${SYMBOLS.pull}</span> pull)</span></label>
					<label class="check"><input type="radio" name="dir-style" value="arrows"> Arrows (→← push, ←→ pull)</label>
					<label class="check"><input type="radio" name="dir-style" value="words"> Words (PUSH, PULL)</label>
					<label class="check"><input type="radio" name="dir-style" value="none"> Show only the notes</label>
				</fieldset>
				<fieldset>
					<legend>Sound</legend>
					<label class="check"><input type="checkbox" id="sound"> Play notes on hover</label>
					<label class="check"><input type="radio" name="instrument" value="harmonica"> Harmonica</label>
					<label class="check"><input type="radio" name="instrument" value="musyngkite"> Accordion (MusyngKite)</label>
					<label class="check"><input type="radio" name="instrument" value="bandoneon"> Bandoneon</label>
				</fieldset>
				<fieldset>
					<legend>Hand colors</legend>
					<label class="swatch-option"><input type="radio" name="palette" value="blue-green">
						<span class="swatch" style="--a:#1f56c4;--b:#23883f"></span> Blue (L) + Green (R)</label>
					<label class="swatch-option"><input type="radio" name="palette" value="blue-orange">
						<span class="swatch" style="--a:#1f56c4;--b:#d4640c"></span> Blue (L) + Orange (R)</label>
					<label class="swatch-option"><input type="radio" name="palette" value="purple-teal">
						<span class="swatch" style="--a:#7a3db8;--b:#0e8585"></span> Purple (L) + Teal (R)</label>
				</fieldset>
				<fieldset>
					<legend>Theme</legend>
					<div class="segmented theme-choice" role="radiogroup" aria-label="Theme">
						<label><input type="radio" name="theme" value="light"><span>Light</span></label>
						<label><input type="radio" name="theme" value="dark"><span>Dark</span></label>
						<label><input type="radio" name="theme" value="pub"><span>Pub</span></label>
					</div>
				</fieldset>
				<fieldset class="settings-reset">
					<legend>Reset</legend>
					<button type="button" id="reset-all" class="reset-all">Reset all settings</button>
					<p class="hint">Deletes every saved choice on this device, including your tunes and My library.</p>
				</fieldset>
			</div>
		</div>
	</div>
	<button type="button" id="stop-all" class="stop-all"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="6" y="6" width="12" height="12" fill="currentColor"/></svg>Stop</button>`;
}

function aboutHtml() {
	return `<dialog id="about" class="about" aria-labelledby="about-title">
		<form method="dialog" class="about-close-form"><button class="about-close" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></form>
		<img src="/img/about.jpg" width="160" height="160" alt="The author plays the guitar while three kids dance.">
		<h2 id="about-title">About me</h2>
		<p>I’m a musician and software developer from Costa Rica. I’ve been playing the Anglo concertina for 7+ years.</p>
		<p>I made Tina Pub for people who teach themselves, like me. Less time looking for the right button, more time playing.</p>
		<p>Tina Pub is free. If it helps you, buy me a pint! Every pint goes into my savings for a better concertina.</p>
		<a class="pint" href="${PINT_URL}" target="_blank" rel="noopener">${PINT_ICON}Buy me a pint</a>
		<p>Ideas, questions or a bug? <a href="/contact">Send me a message</a>.</p>
		<p class="about-thanks">Thanks to <a href="https://github.com/gleitz/midi-js-soundfonts" target="_blank" rel="noopener">MIDI.js Soundfonts</a> for the sound samples,
			<a href="https://www.concertina.info/" target="_blank" rel="noopener">concertina.info</a> for the button layouts, and
			<a href="https://thesession.org/" target="_blank" rel="noopener">The Session</a> for the example tunes.</p>
		<p class="about-powered">Powered by <a href="https://spacefast.com/" target="_blank" rel="noopener">Spacefast</a>.</p>
	</dialog>`;
}

function keyboardHtml() {
	return `<div class="sheet-head">
		<div class="keyboard-head">
			<h2 id="keyboard-title"></h2>
			<select id="system-keyboard" class="system-select" aria-label="System">${SYSTEM_OPTIONS}</select>
			<button type="button" id="pin-keyboard" class="pin-toggle" aria-pressed="false" title="Keep the keyboard visible at the bottom of the screen">
				${PIN_ICON}<span class="pin-label">Pin</span>
			</button>
		</div>
		<p class="hint controls">Top half of each button: push. Bottom half: pull.</p>
	</div>
	<div id="keyboard"></div>`;
}

const STAR_HTML =
	'<button type="button" id="star" class="star-toggle" aria-pressed="false" aria-label="Save to My library" title="Save to My library"><svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" stroke-width="1.75" stroke-linejoin="miter" aria-hidden="true"><path d="M12 2.8l2.85 5.95 6.55.85-4.8 4.55 1.2 6.5L12 17.5l-5.8 3.15 1.2-6.5-4.8-4.55 6.55-.85z"/></svg></button>';

function subscribeFormHtml(source) {
	return `<form class="form-stack subscribe-form" data-source="${source}" novalidate>
		<label class="form-field"><span>Name</span><input type="text" name="name" autocomplete="name" maxlength="100" required></label>
		<label class="form-field"><span>Email</span><input type="email" name="email" autocomplete="email" maxlength="254" required></label>
		<input type="text" name="website" class="form-trap" tabindex="-1" autocomplete="off" aria-hidden="true">
		<button type="submit" class="load-btn">Let me know</button>
		<p class="hint form-status" aria-live="polite">We use your email only for news about Tina Pub.</p>
	</form>`;
}

function subscribeBlockHtml(page) {
	return `<section class="subscribe-block" aria-labelledby="subscribe-title">
		<h2 id="subscribe-title">Keep me up to date</h2>
		<p>We are working on your own account, so My library goes with you to every device, and on other new features. Get an email when new features are available.</p>
		${subscribeFormHtml(page)}
		<p class="subscribe-contact">Do you have an idea for a feature? <a href="/contact">Send me a message</a>.</p>
	</section>`;
}

export function renderShell(page) {
	document.querySelector('#topbar').innerHTML = headerHtml(page);
	document.body.insertAdjacentHTML('beforeend', aboutHtml());
	if (page !== 'contact') {
		document.querySelector('main').insertAdjacentHTML('beforeend', subscribeBlockHtml(page));
	}
	document.querySelector('[data-star]')?.replaceWith(document.createRange().createContextualFragment(STAR_HTML));
	const keyboard = document.querySelector('#keyboard-wrap');
	if (keyboard) {
		keyboard.innerHTML = keyboardHtml();
	}
}
