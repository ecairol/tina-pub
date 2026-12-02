import { store } from '../core/store.js';
import { $ } from '../core/dom.js';

// My library: starred tunes, scales and chord progressions, saved in this browser. Entries saved before
// scales existed have no kind, so they read as tunes. "chords" entries (a whole key) are no longer made.
export const readLibrary = () =>
	store
		.get('library', [])
		.map((entry) => ({ kind: 'tune', ...entry }))
		.filter((entry) => entry.kind !== 'chords');

export const writeLibrary = (library) => store.set('library', library);

export const LIBRARY_PAGES = { tune: '/tunes', scale: '/', progression: '/chords' };

// The page's builder of the entry on screen, or null when there is nothing to save.
let entryOnScreen = () => null;

export function initStar(entryOf) {
	entryOnScreen = entryOf;
	$('#star').addEventListener('click', () => {
		const entry = entryOnScreen();
		if (!entry) {
			return;
		}
		const library = readLibrary();
		const index = library.findIndex((x) => x.id === entry.id);
		if (index >= 0) {
			library.splice(index, 1);
		} else {
			library.push({ ...entry, added: Date.now() });
		}
		writeLibrary(library);
		updateStar();
	});
}

// Shows whether the item on screen is starred. A starred item also takes the learner's latest
// setup (fingering, moved notes, voicings, tempo), so My library opens it the way they left it.
export function updateStar() {
	const star = $('#star');
	if (!star) {
		return;
	}
	const entry = entryOnScreen();
	const library = readLibrary();
	const index = entry ? library.findIndex((x) => x.id === entry.id) : -1;
	if (index >= 0) {
		const next = { ...library[index], ...entry };
		if (JSON.stringify(next) !== JSON.stringify(library[index])) {
			library[index] = next;
			writeLibrary(library);
		}
	}
	const saved = index >= 0;
	star.disabled = !entry;
	star.setAttribute('aria-pressed', String(saved));
	star.title = saved ? 'Remove from My library' : 'Save to My library';
	star.setAttribute('aria-label', star.title);
}

// The entry that My library sent with ?saved=<id>. Removes the query from the address.
export function savedEntry(kind) {
	const id = new URLSearchParams(location.search).get('saved');
	if (!id) {
		return null;
	}
	history.replaceState(null, '', location.pathname);
	return readLibrary().find((x) => x.id === id && x.kind === kind) || null;
}
