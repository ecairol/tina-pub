const PAGES = [
	{ id: 'scales', href: 'index.html', label: 'Scales' },
	{ id: 'chords', href: 'chords.html', label: 'Chords' },
	{ id: 'tunes', href: 'tunes.html', label: 'Tunes' },
];

const SYSTEM_OPTIONS = '<option value="wheatstone">Wheatstone</option><option value="jeffries">Jeffries</option>';

const GEAR_ICON =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';

const PIN_ICON =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';

function headerHtml(page) {
	const nav = PAGES.map((p) => `<a href="${p.href}"${p.id === page ? ' aria-current="page"' : ''}>${p.label}</a>`).join('');
	return `<div class="topbar-inner">
		<h1>Concertina Pub</h1>
		<nav class="nav" aria-label="Pages">${nav}</nav>
		<span class="sound-hint">Click anywhere to enable sound</span>
		<div class="settings">
			<button type="button" id="settings-toggle" class="settings-toggle" aria-expanded="false" aria-controls="settings-panel">${GEAR_ICON}<span>Settings</span></button>
			<div id="settings-panel" class="settings-panel" hidden>
				<fieldset>
					<legend>System</legend>
					<select id="system" class="system-select">${SYSTEM_OPTIONS}</select>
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
					<legend>Push / pull</legend>
					<label class="check"><input type="radio" name="dir-style" value="arrows"> Arrows (→← push, ←→ pull)</label>
					<label class="check"><input type="radio" name="dir-style" value="words"> Words (PUSH, PULL)</label>
					<label class="check"><input type="radio" name="dir-style" value="none"> I don’t do squeezeboxes, sir.</label>
				</fieldset>
				<fieldset>
					<legend>Sound</legend>
					<label class="check"><input type="checkbox" id="sound"> Play notes on hover</label>
					<label class="check"><input type="radio" name="instrument" value="harmonica"> Harmonica</label>
					<label class="check"><input type="radio" name="instrument" value="musyngkite"> Accordion (MusyngKite)</label>
					<label class="check"><input type="radio" name="instrument" value="bandoneon"> Bandoneon</label>
				</fieldset>
				<fieldset class="settings-reset">
					<legend>Reset</legend>
					<button type="button" id="reset-all" class="reset-all">Reset all settings</button>
					<p class="hint">Deletes every saved choice on this device, including your tune and fingers.</p>
				</fieldset>
			</div>
		</div>
	</div>`;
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
		<p class="hint controls">Top half of each button: push. Bottom half: pull. Badge: finger. Click a button to change its finger.
			<button type="button" id="reset-fingers" class="link">Reset fingers</button></p>
	</div>
	<div id="keyboard"></div>`;
}

export function renderShell(page) {
	document.querySelector('#topbar').innerHTML = headerHtml(page);
	document.querySelector('#keyboard-wrap').innerHTML = keyboardHtml();
}
