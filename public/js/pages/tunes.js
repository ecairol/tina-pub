import { meterOrDefault, countInBeats } from '../music/meter.js';
import { scaleForKey } from '../music/scales.js';
import { TUNE_SITES, siteOf, parseTuneLink, jamdaPage, searchTune, looksLikeLink, shareQuery, parseShareQuery } from '../sources/index.js';
import { state, currentStyle, currentTranspose } from '../core/state.js';
import { store } from '../core/store.js';
import { $, outLink } from '../core/dom.js';
import { start } from '../ui/app.js';
import { render } from '../ui/render.js';
import { renderTab, initTab } from '../ui/tab.js';
import { clearChoices, choicesOnScreen, restoreChoices, restoreStyle } from '../ui/choices.js';
import { initPlayControls, stopPlayback, tuneSteps, setTempoUnit } from '../ui/player.js';
import { initStar, updateStar, savedEntry } from '../ui/library.js';

const URL_HELP =
	'Or paste the link of a tune page on <a href="https://thesession.org/" target="_blank" rel="noopener">thesession.org</a> or <a href="https://jamda.app/" target="_blank" rel="noopener">jamda.app</a>. The app loads its ABC notation.';

const currentMeter = () => meterOrDefault(state.tune?.meter);

const MAX_TRANSPOSE = 12;
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const transposeLabel = (n) => n && `${signed(n)} semitone${Math.abs(n) === 1 ? '' : 's'}`;

// Moves the tune on screen up or down by semitones. Each tune title keeps its own value.
function setTranspose(n) {
	if (n) {
		state.transposes[state.title] = n;
	} else {
		delete state.transposes[state.title];
	}
	store.set('transpose', state.transposes);
	stopPlayback();
	render();
}

function showTranspose() {
	const n = currentTranspose();
	$('#transpose-value').textContent = signed(n);
	$('#transpose-down').disabled = n <= -MAX_TRANSPOSE;
	$('#transpose-up').disabled = n >= MAX_TRANSPOSE;
}

// Takes the Q: tempo when a new tune loads.
function updateTempoUnit(tune, isNew) {
	const m = meterOrDefault(tune.meter);
	setTempoUnit(m);
	if (isNew && tune.tempo) {
		$('#tempo').value = String(Math.round((tune.tempo.bpm * tune.tempo.unit) / m.beat));
		$('#tempo').dispatchEvent(new Event('change'));
	}
}

function setTuneSource(source) {
	$('#source-url').hidden = source !== 'url';
	$('#source-abc').hidden = source !== 'abc';
	document.querySelector(`input[name="source"][value="${source}"]`).checked = true;
	store.set('tuneSource', source);
}

// The field text of the tune on screen. The button reads Clear while the field still shows it, and Load for new text.
let loadedText = '';

// The status line under the link field. A loaded tune links back to its site, and to its source and licence when the site gives them.
function urlStatus(text, { error = false, tune, setting, link } = {}) {
	const status = $('#url-status');
	status.classList.toggle('is-error', error);
	status.textContent = text;
	if (link) {
		status.append(outLink(link.href, link.text), '.');
	}
	if (!tune) {
		return;
	}
	status.append(outLink(siteOf(tune).url(tune, setting), siteOf(tune).label), '.');
	if (setting?.source) {
		status.append(' Source: ', setting.source.url ? outLink(setting.source.url, setting.source.name) : setting.source.name);
		if (setting.licence) {
			status.append(', licence ', setting.licence.url ? outLink(setting.licence.url, setting.licence.code) : setting.licence.code);
		}
		status.append('.');
	}
}

// The tune from a tune site, with the id of its chosen setting in "current". It lasts until the learner leaves the page.
let sessionTune = null;

// Shows the loaded tune in the setting select and the status line, or clears both.
function showLoadedTune(tune, settingId) {
	const select = $('#tune-setting');
	$('.setting-field').hidden = !tune || tune.settings.length < 2;
	if (!tune) {
		sessionTune = null;
		$('#tune-url').value = '';
		loadedText = '';
		updateLoadButton();
		urlStatus('');
		$('#url-status').innerHTML = URL_HELP;
		return null;
	}
	const site = siteOf(tune);
	const setting = tune.settings.find((x) => x.id === settingId) || tune.settings[0];
	select.innerHTML = '';
	tune.settings.forEach((x, i) => {
		const label = [`${i + 1}`, site.key(x.key), [x.member, x.year].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
		select.add(new Option(label, x.id, false, x.id === setting.id));
	});
	const kind = tune.type ? `, a ${tune.type}` : '';
	const count = tune.settings.length === 1 ? '1 version' : `${tune.settings.length} versions`;
	urlStatus(`${tune.name}${kind}. ${count} on `, { tune, setting });
	return setting;
}

function loadSetting(tune, settingId) {
	const setting = showLoadedTune(tune, settingId);
	sessionTune = { ...tune, current: setting.id };
	$('#abc').value = siteOf(tune).abc(tune, setting);
	$('#abc').dispatchEvent(new Event('input'));
}

function updateLoadButton() {
	const text = $('#tune-url').value.trim();
	const clear = Boolean(text) && text === loadedText;
	const btn = $('#url-form .load-btn');
	btn.textContent = clear ? 'Clear' : 'Load';
	// A plain button for Clear, so Enter in the field still loads.
	btn.type = clear ? 'button' : 'submit';
}

let tuneRequest;
async function loadTuneUrl(version) {
	const text = $('#tune-url').value.trim();
	const ref = parseTuneLink(text);
	if (!ref && (!text || looksLikeLink(text))) {
		urlStatus('Type the name of a tune, or paste a link to a tune on thesession.org or jamda.app.', { error: true });
		return;
	}
	const site = TUNE_SITES[ref?.site || 'session'];
	tuneRequest?.abort();
	const request = (tuneRequest = new AbortController());
	urlStatus(ref ? 'Loading the tune…' : 'Searching The Session…');
	try {
		const id = ref ? ref.id : await searchTune(text, request.signal);
		const tune = await site.fetch(id, request.signal);
		loadSetting(tune, version ? tune.settings[version - 1]?.id : ref?.setting);
		loadedText = text;
		updateLoadButton();
	} catch (err) {
		if (err.name === 'AbortError') {
			return;
		}
		if (err.message === 'closed') {
			urlStatus('This tune is not open for export. ', { error: true, link: { href: jamdaPage(ref.id), text: 'Open it on Jam-da' } });
		} else if (err.message === 'no-match') {
			urlStatus('The Session has no tune with this name. Check the spelling, or paste a link.', { error: true });
		} else {
			urlStatus(err.message === 'not-found' ? `${site.label} has no tune at this link. Check the link.` : 'The tune did not load. Check your connection, or paste the ABC notation instead.', { error: true });
		}
	}
}

const hashText = (text) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7).toString(36);

// The learner's setup of the tune on screen, kept with its library entry.
const tuneSetup = () => ({ abcTitle: state.title, style: currentStyle(), transpose: state.transpose, tempo: Number($('#tempo').value), choices: choicesOnScreen() });

// The setting of a tune site that is on screen, or null for pasted or edited ABC.
function settingOnScreen() {
	const tune = sessionTune;
	const index = tune ? tune.settings.findIndex((x) => x.id === tune.current) : -1;
	const setting = tune?.settings[index];
	return setting && siteOf(tune).abc(tune, setting) === $('#abc').value.trim() ? { tune, setting, version: index + 1 } : null;
}

// Links the key of the tune on screen to its scale on the Scales page.
function showScaleTip() {
	const scale = settingOnScreen() && scaleForKey(state.tune.key);
	$('#scale-tip').hidden = !scale;
	if (scale) {
		const link = Object.assign(document.createElement('a'), { href: `/?scale=${scale.id}`, textContent: `Practice the ${scale.label} scale` });
		$('#scale-tip').replaceChildren(`This tune is in ${scale.label}. `, link, ' first.');
	}
}

// The tune on the page as a library entry: a setting from a tune site, or pasted ABC.
function currentEntry() {
	const abc = $('#abc').value.trim();
	if (!abc || !state.tune?.notes.length) {
		return null;
	}
	const onScreen = settingOnScreen();
	if (onScreen) {
		const { tune, setting, version } = onScreen;
		const site = siteOf(tune);
		const meta = [tune.type && tune.type[0].toUpperCase() + tune.type.slice(1), `Version ${version}`, site.key(setting.key), transposeLabel(state.transpose), site.label];
		const id = tune.site === 'jamda' ? `jamda:${tune.id}:${setting.id}` : `session:${setting.id}`;
		return { kind: 'tune', id, title: tune.name, meta: meta.filter(Boolean).join(' · '), url: site.url(tune, setting), ...tuneSetup() };
	}
	const key = state.tune.fromKey || state.tune.key;
	const meta = [key && `Key: ${key}`, transposeLabel(state.transpose), state.tune.meter, 'ABC'];
	return { kind: 'tune', id: `abc:${hashText(abc)}`, title: state.title, meta: meta.filter(Boolean).join(' · '), abc, ...tuneSetup() };
}

// The tempo of a tune opened from My library. It waits for the tune to load, so the Q: tempo does not replace it.
let savedTempo = null;

// Opens a tune that My library sent with ?saved=<id>, with its fingering, moved notes and tempo.
function openSavedTune() {
	const entry = savedEntry('tune');
	if (!entry) {
		return;
	}
	restoreStyle(entry.abcTitle, entry.style);
	if (entry.abcTitle) {
		state.transposes[entry.abcTitle] = entry.transpose || 0;
		store.set('transpose', state.transposes);
	}
	restoreChoices(entry.choices);
	savedTempo = entry.tempo ? { id: entry.id, tempo: entry.tempo } : null;
	if (entry.url) {
		setTuneSource('url');
		$('#tune-url').value = entry.url;
		loadTuneUrl();
	} else if (entry.abc) {
		setTuneSource('abc');
		showLoadedTune(null);
		$('#abc').value = entry.abc;
	}
}

// True until the tune of a shared link loads, so a failed link stays in the address and a reload tries it again.
let openingLink = false;

// Keeps the address on the tune and version on screen, so the learner can share it.
// Other ABC has no address, so the history entry keeps it for a reload or the Back button.
function syncAddress() {
	if (openingLink) {
		return;
	}
	const onScreen = settingOnScreen();
	const query = onScreen ? shareQuery(onScreen.tune, onScreen.version) : '';
	const abc = onScreen ? '' : $('#abc').value;
	if (query !== location.search || abc !== (history.state?.abc || '')) {
		history.replaceState(abc ? { abc } : null, '', location.pathname + query);
	}
}

// Opens the tune of a shared link: ?id=<tune>&version=<n>, or ?s=<name>.
function openSharedTune() {
	const shared = parseShareQuery(location.search);
	if (!shared) {
		return;
	}
	openingLink = true;
	setTuneSource('url');
	$('#tune-url').value = shared.text;
	updateLoadButton();
	loadTuneUrl(shared.version);
}

function initTuneSource() {
	setTuneSource(store.get('tuneSource', 'url'));
	document.querySelectorAll('input[name="source"]').forEach((input) => input.addEventListener('change', () => setTuneSource(input.value)));
	$('#url-form').addEventListener('submit', (e) => {
		e.preventDefault();
		loadTuneUrl();
	});
	$('#url-form .load-btn').addEventListener('click', (e) => {
		if (e.currentTarget.type !== 'button') {
			return;
		}
		tuneRequest?.abort();
		showLoadedTune(null);
		$('#abc').value = '';
		$('#abc').dispatchEvent(new Event('input'));
		$('#tune-url').focus();
	});
	$('#tune-url').addEventListener('paste', () => setTimeout(() => loadTuneUrl()));
	$('#tune-url').addEventListener('input', () => {
		updateLoadButton();
		if (!$('#tune-url').value.trim()) {
			tuneRequest?.abort();
			showLoadedTune(null);
			$('#abc').value = '';
			$('#abc').dispatchEvent(new Event('input'));
		}
	});
	$('#tune-setting').addEventListener('change', () => {
		if (sessionTune) {
			loadSetting(sessionTune, Number($('#tune-setting').value));
		}
	});
	let exampleClick = 0;
	document.querySelectorAll('.example').forEach((btn) =>
		btn.addEventListener('click', async () => {
			const click = ++exampleClick;
			const status = $('#example-status');
			status.classList.remove('is-error');
			status.textContent = 'Loading the tune…';
			$('#tune-url').value = btn.dataset.url;
			await loadTuneUrl();
			if (click !== exampleClick) {
				return;
			}
			// The link status line is hidden while ABC notation is selected, so the error shows here too.
			const urlLine = $('#url-status');
			const failed = urlLine.classList.contains('is-error');
			status.classList.toggle('is-error', failed);
			status.replaceChildren(...(failed ? [...urlLine.childNodes].map((n) => n.cloneNode(true)) : []));
		})
	);
	initStar(currentEntry);
	openSavedTune();
	openSharedTune();
}

start({
	tab: true,
	init() {
		initPlayControls('tuneTempo', 100);
		$('#transpose-down').addEventListener('click', () => setTranspose(currentTranspose() - 1));
		$('#transpose-up').addEventListener('click', () => setTranspose(currentTranspose() + 1));
		$('#tempo').addEventListener('change', updateStar);
		let timer;
		$('#abc').addEventListener('input', () => {
			openingLink = false;
			clearTimeout(timer);
			timer = setTimeout(() => {
				stopPlayback();
				clearChoices();
				render();
			}, 250);
		});
		// A click on Tunes from this same address keeps history.state, but it must open an empty page.
		const returning = performance.getEntriesByType('navigation')[0]?.type !== 'navigate';
		$('#abc').value = (returning && history.state?.abc) || '';
		initTuneSource();
		initTab();
	},
	render() {
		// The sheet must show before the tab draws: a hidden #output has no width, so every bar gets its own row.
		$('.sheet').hidden = !$('#abc').value.trim();
		const { tune, isNew } = renderTab($('#abc').value);
		updateTempoUnit(tune, isNew);
		if (savedTempo && currentEntry()?.id === savedTempo.id) {
			$('#tempo').value = String(savedTempo.tempo);
			$('#tempo').dispatchEvent(new Event('change'));
			savedTempo = null;
		}
		$('.sheet').hidden = !tune.notes.length;
		showTranspose();
		showScaleTip();
		updateStar();
		syncAddress();
	},
	steps: () => tuneSteps(state.tune),
	countIn: () => countInBeats(currentMeter()),
});
