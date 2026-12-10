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
	return chords;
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

// Root and fifth only. Irish players often leave out the third so the chord fits major and minor tunes.
export function openChord(chord) {
	const [root, , fifth] = chord.pcs;
	return { ...chord, name: `${chord.name.replace(/[m°]$/, '')}5`, pcs: [root, fifth], open: true };
}

// The root in octaves, for a chord that the concertina cannot play: the diminished chord, or any chord with no voicing.
export function octaveChord(chord) {
	return { ...chord, name: `${chord.name.replace(/[m°]$/, '')} oct`, pcs: [chord.pcs[0]], octaves: true };
}

// Voicings that players prefer, as "button:direction". The first match becomes the default voicing.
// An "extra" voicing breaks the search rules (it uses both hands), so it is added to the list by hand.
const PREFERRED = {
	G5: { default: ['L-C-1:pull', 'L-C-3:pull', 'L-acc-4:pull'] },
	A5: { default: ['L-acc-2:push', 'L-C-4:push'] },
	B5: { extra: ['L-G-1:push', 'L-G-4:push', 'R-G-2:push'] },
};

export const voicingKey = (notes) => notes.map((n) => `${n.button.id}:${n.dir}`).sort().join(' ');

// One finger per button, except that a finger can hold its reach button and its home button together in one row (L4′ + L4).
function fingersFit(notes) {
	const byFinger = new Map();
	for (const n of notes) {
		const key = `${n.button.side}${n.finger}`;
		byFinger.set(key, [...(byFinger.get(key) || []), n]);
	}
	return [...byFinger.values()].every((group) => group.length === 1 || (group.length === 2 && group[0].button.row === group[1].button.row && group.some((n) => n.reach)));
}

function extraVoicing(chord, buttons, fingerOf, isReach) {
	const spec = PREFERRED[chord.name]?.extra;
	if (!spec) {
		return null;
	}
	const notes = [];
	for (const item of spec) {
		const [id, dir] = item.split(':');
		const button = buttons.find((b) => b.id === id);
		const midi = button?.[`${dir}Midi`];
		if (midi === undefined || !chord.pcs.includes(midi % 12)) {
			return null;
		}
		notes.push({ button, dir, midi, finger: fingerOf(button), reach: isReach(button) });
	}
	notes.sort((a, b) => a.midi - b.midi);
	return { dir: notes[0].dir, side: 'both', notes, cost: 0 };
}

export function defaultPick(chord, voicings) {
	const spec = PREFERRED[chord.name];
	const wanted = spec && [...(spec.default || spec.extra)].sort().join(' ');
	return Math.max(0, voicings.findIndex((v) => voicingKey(v.notes) === wanted));
}

// Every note of a chord on an Anglo must sound in the same bellows direction, one finger per button.
export function chordVoicings(chord, buttons, fingerOf, isReach, limit = 6) {
	const [root, third, fifth] = chord.octaves
		? [chord.pcs[0], chord.pcs[0], chord.pcs[0]]
		: chord.open
			? [chord.pcs[0], chord.pcs[1], chord.pcs[1]]
			: chord.pcs;
	const sizes = chord.octaves ? [3, 2] : chord.open ? [2, 3] : [3, 4];
	const found = [];
	for (const dir of ['push', 'pull']) {
		// Octaves may use both hands, so the drone can reach 3 notes.
		for (const side of chord.octaves ? ['L', 'R', 'both'] : ['L', 'R']) {
			const cands = buttons
				.filter((b) => (side === 'both' || b.side === side) && chord.pcs.includes(b[`${dir}Midi`] % 12))
				.map((b) => ({ button: b, dir, midi: b[`${dir}Midi`], finger: fingerOf(b), reach: isReach(b) }));
			for (const size of sizes) {
				for (const notes of combinations(cands, size)) {
					const pcs = new Set(notes.map((n) => n.midi % 12));
					const midis = new Set(notes.map((n) => n.midi));
					const hands = new Set(notes.map((n) => n.button.side));
					if (!pcs.has(root) || !pcs.has(third) || midis.size < notes.length || !fingersFit(notes) || (side === 'both' && hands.size < 2)) {
						continue;
					}
					notes.sort((a, b) => a.midi - b.midi);
					const span = notes[notes.length - 1].midi - notes[0].midi;
					const rows = new Set(notes.map((n) => n.button.row));
					let cost = 0;
					cost += pcs.has(fifth) ? 0 : 1.2;
					cost += notes[0].midi % 12 === root ? 0 : 1;
					cost += side === 'R' ? 1.5 : side === 'both' ? 0.8 : 0;
					cost += chord.octaves ? 0 : Math.max(0, span - 12) * 0.25;
					cost += (rows.size - 1) * 0.2;
					cost += notes.filter((n) => n.button.row === 'acc' || n.button.row === 'bottom').length * 0.6;
					cost += notes.filter((n) => n.reach).length * 0.3;
					cost += size === 4 ? 0.2 : size === 2 ? (chord.octaves ? 1 : 0.15) : 0;
					found.push({ dir, side, notes, cost });
				}
			}
		}
	}
	const best = found.sort((a, b) => a.cost - b.cost).slice(0, limit);
	const extra = extraVoicing(chord, buttons, fingerOf, isReach);
	return extra ? [extra, ...best.filter((v) => voicingKey(v.notes) !== voicingKey(extra.notes))] : best;
}
