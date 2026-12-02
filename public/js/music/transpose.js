import { SEMI, keyFifths, keySignature, noteName } from './abc.js';

const LETTERS = 'CDEFGAB';
const ACC = { 1: '#', 0: '', '-1': 'b' };
const mod12 = (n) => ((n % 12) + 12) % 12;

// The K: value moved by some semitones, spelled with the fewest sharps or flats. An unknown key stays as it is.
export function transposeKey(key, semitones) {
	const m = (key || '').trim().match(/^([A-G])([#b]?)(.*)$/);
	if (!m || keyFifths(key) === null) {
		return key;
	}
	const pc = mod12(SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + semitones);
	let best = null;
	for (const alter of [0, 1, -1]) {
		for (const letter of LETTERS) {
			if (mod12(SEMI[letter] + alter) === pc) {
				const name = `${letter}${ACC[alter]}${m[3]}`;
				if (!best || Math.abs(keyFifths(name)) < Math.abs(keyFifths(best))) {
					best = name;
				}
			}
		}
	}
	return best;
}

// The name of a pitch in a key: the key's own letter if it has one, else a natural, else a sharp or a flat by the key.
function spell(midi, sig, flats) {
	const pc = mod12(midi);
	const fits = (letter, alter) => mod12(SEMI[letter] + alter) === pc;
	const pick = (alterOf) => {
		const letter = [...LETTERS].find((l) => fits(l, alterOf(l)));
		return letter ? [letter, alterOf(letter)] : null;
	};
	const [letter, alter] = pick((l) => sig[l] || 0) || pick(() => 0) || pick(() => (flats ? -1 : 1)) || pick(() => (flats ? 1 : -1));
	return noteName(letter, alter, (midi - SEMI[letter] - alter) / 12 - 1);
}

// Moves every note of a parsed tune by some semitones, in place, and respells the notes in the new key.
export function transposeTune(tune, semitones) {
	if (!semitones) {
		return tune;
	}
	const key = transposeKey(tune.key, semitones);
	const sig = keySignature(key);
	const flats = (keyFifths(key) ?? 0) < 0;
	for (const note of tune.notes) {
		note.midi += semitones;
		note.name = spell(note.midi, sig, flats);
	}
	tune.fromKey = tune.key;
	tune.key = key;
	return tune;
}
