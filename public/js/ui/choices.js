import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { page } from '../core/page.js';

// The learner's button choices, saved per page, system and tune as "button:dir:midi" for each note index.
// On load a saved choice applies only when that note still has the same pitch and the button still plays it.
// A transposed tune has its own choices, so its key ends with the semitones.
const tuneTail = () => `|${state.title}|${state.notes.length}${state.transpose ? `|${state.transpose}` : ''}`;

export const choiceKey = () => `${page.id}|${state.system}${tuneTail()}`;

export function clearChoices() {
	state.overrides.clear();
	state.locked.clear();
	state.choiceKey = null;
}

export function forgetChoices() {
	const all = store.get('choices', {});
	delete all[choiceKey()];
	store.set('choices', all);
	clearChoices();
}

export function saveChoices() {
	const encode = (map) =>
		Object.fromEntries(
			[...map].flatMap(([i, j]) => {
				const midi = state.notes[i]?.midi;
				const option = state.index.get(midi)?.[j];
				return option ? [[i, `${option.button.id}:${option.dir}:${midi}`]] : [];
			})
		);
	const all = store.get('choices', {});
	all[state.choiceKey] = { picked: encode(state.overrides), locked: encode(state.locked) };
	store.set('choices', all);
}

export function loadChoices() {
	state.overrides.clear();
	state.locked.clear();
	state.choiceKey = choiceKey();
	const saved = store.get('choices', {})[state.choiceKey];
	const decode = (entries, map) => {
		for (const [i, code] of Object.entries(entries || {})) {
			const [id, dir, midi] = code.split(':');
			const note = state.notes[i];
			const j = note && note.midi === Number(midi) ? state.index.get(note.midi).findIndex((o) => o.button.id === id && o.dir === dir) : -1;
			if (j >= 0) {
				map.set(Number(i), j);
			}
		}
	};
	decode(saved?.picked, state.overrides);
	decode(saved?.locked, state.locked);
}

// The option a note must use: the learner's pick, or a lock from an earlier pick.
export const fixedChoice = (i) => (state.overrides.has(i) ? state.overrides.get(i) : state.locked.get(i));

// The saved choices of the tune or scale on screen, for every system, to keep in a library entry.
export function choicesOnScreen() {
	const tail = tuneTail();
	const all = store.get('choices', {});
	return Object.fromEntries(Object.entries(all).filter(([key]) => key.startsWith(`${page.id}|`) && key.endsWith(tail)));
}

// Puts a library entry's choices back, so the next render uses them.
export function restoreChoices(saved) {
	if (saved) {
		store.set('choices', { ...store.get('choices', {}), ...saved });
	}
	clearChoices();
}

// Puts back the fingering style that a library entry saved for its tune or scale title.
export function restoreStyle(title, style) {
	if (title && style) {
		state.styles[title] = style;
		store.set('styles', state.styles);
	}
}
