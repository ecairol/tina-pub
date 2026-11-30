import { keySignature } from './abc.js';

const LETTERS = 'CDEFGAB';
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

// Degrees for "Main 3". Modal Irish tunes lean on the flat seventh chord.
const MAIN = { maj: [0, 3, 4], min: [0, 6, 3], dor: [0, 6, 3], mix: [0, 6, 3] };

function modeOf(key) {
	const suffix = key.slice(1).replace(/^[#b]/, '').toLowerCase();
	if (suffix === 'm' || suffix.startsWith('min') || suffix.startsWith('aeo')) {
		return 'min';
	}
	return ['dor', 'mix'].includes(suffix.slice(0, 3)) ? suffix.slice(0, 3) : 'maj';
}

export function keyChords(key, set) {
	const sig = keySignature(key);
	const tonic = LETTERS.indexOf(key[0]);
	const degrees = Array.from({ length: 7 }, (_, i) => {
		const letter = LETTERS[(tonic + i) % 7];
		const alter = sig[letter] || 0;
		return { letter, alter, pc: (SEMI[letter] + alter + 12) % 12 };
	});

	const chords = degrees.map((root, i) => {
		const third = degrees[(i + 2) % 7];
		const fifth = degrees[(i + 4) % 7];
		const i3 = (third.pc - root.pc + 12) % 12;
		const i5 = (fifth.pc - root.pc + 12) % 12;
		const quality = i5 !== 7 ? 'dim' : i3 === 4 ? 'major' : 'minor';
		const acc = root.alter > 0 ? '♯' : root.alter < 0 ? '♭' : '';
		const roman = quality === 'major' ? ROMAN[i] : ROMAN[i].toLowerCase();
		return {
			degree: i,
			name: `${root.letter}${acc}${quality === 'minor' ? 'm' : quality === 'dim' ? '°' : ''}`,
			roman: quality === 'dim' ? `${roman}°` : roman,
			quality,
			pcs: [root.pc, third.pc, fifth.pc],
		};
	});

	if (set === 'main') {
		return MAIN[modeOf(key)].map((d) => chords[d]);
	}
	return chords.filter((c) => c.quality !== 'dim');
}

function combinations(items, k, start = 0, acc = [], out = []) {
	if (acc.length === k) {
		out.push(acc);
		return out;
	}
	for (let i = start; i < items.length; i++) {
		combinations(items, k, i + 1, [...acc, items[i]], out);
	}
	return out;
}

// Every note of a chord on an Anglo must sound in the same bellows direction, one finger per button.
export function chordVoicings(chord, buttons, fingerOf, isReach, limit = 6) {
	const [root, third, fifth] = chord.pcs;
	const found = [];
	for (const dir of ['push', 'pull']) {
		for (const side of ['L', 'R']) {
			const cands = buttons
				.filter((b) => b.side === side && chord.pcs.includes(b[`${dir}Midi`] % 12))
				.map((b) => ({ button: b, dir, midi: b[`${dir}Midi`], finger: fingerOf(b), reach: isReach(b) }));
			for (const size of [3, 4]) {
				for (const notes of combinations(cands, size)) {
					const pcs = new Set(notes.map((n) => n.midi % 12));
					const midis = new Set(notes.map((n) => n.midi));
					const fingers = new Set(notes.map((n) => n.finger));
					if (!pcs.has(root) || !pcs.has(third) || midis.size < notes.length || fingers.size < notes.length) {
						continue;
					}
					notes.sort((a, b) => a.midi - b.midi);
					const span = notes[notes.length - 1].midi - notes[0].midi;
					const rows = new Set(notes.map((n) => n.button.row));
					let cost = 0;
					cost += pcs.has(fifth) ? 0 : 1.2;
					cost += notes[0].midi % 12 === root ? 0 : 1;
					cost += side === 'R' ? 1.5 : 0;
					cost += Math.max(0, span - 12) * 0.25;
					cost += (rows.size - 1) * 0.2;
					cost += notes.filter((n) => n.button.row === 'acc').length * 0.6;
					cost += notes.filter((n) => n.reach).length * 0.3;
					cost += size === 4 ? 0.2 : 0;
					found.push({ dir, side, notes, cost });
				}
			}
		}
	}
	return found.sort((a, b) => a.cost - b.cost).slice(0, limit);
}
