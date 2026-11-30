// Source: concertina.info/tina.faq/images/finger3.htm (30-button C/G charts).
// Octaves are inferred from the chart positions; the accidental-row octaves need checking on a real instrument.
// Each entry is "push/pull". Buttons are listed from column 1 to 5:
// left side from the outer end toward the bellows, right side from the bellows outward.

export const ROWS = ['acc', 'C', 'G'];

export const ROW_LABELS = { acc: 'Accidental', C: 'C row', G: 'G row' };

const SHARED_LEFT = {
	acc: ['E3/F3', 'A3/Bb3', 'C#4/D#4', 'A4/G4', 'G#4/Bb4'],
	C: ['C3/G3', 'G3/B3', 'C4/D4', 'E4/F4', 'G4/A4'],
};

const SHARED_RIGHT = {
	C: ['C5/B4', 'E5/D5', 'G5/F5', 'C6/A5', 'E6/B5'],
	G: ['G5/F#5', 'B5/A5', 'D6/C6', 'G6/E6', 'B6/F#6'],
};

export const SYSTEMS = {
	wheatstone: {
		label: 'Wheatstone',
		L: { ...SHARED_LEFT, G: ['B3/D4', 'D4/F#4', 'G4/A4', 'B4/C5', 'D5/E5'] },
		R: { ...SHARED_RIGHT, acc: ['C#5/D#5', 'A5/G5', 'G#5/Bb5', 'C#6/D#6', 'A6/F6'] },
	},
	jeffries: {
		label: 'Jeffries',
		L: { ...SHARED_LEFT, G: ['B3/A3', 'D4/F#4', 'G4/A4', 'B4/C5', 'D5/E5'] },
		R: { ...SHARED_RIGHT, acc: ['D#5/C#5', 'C#5/D#5', 'G#5/G5', 'C#6/Bb5', 'A6/D6'] },
	},
};

// Finger per column. 1 = index, 4 = pinky. The index finger sits nearest the bellows on both sides.
export const DEFAULT_FINGERS = {
	L: [4, 4, 3, 2, 1],
	R: [1, 2, 3, 4, 4],
};

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToMidi(name) {
	const m = name.match(/^([A-G])([#b]?)(\d)$/);
	if (!m) {
		throw new Error(`Bad note name: ${name}`);
	}
	const alter = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
	return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + alter;
}

export function buildButtons(system) {
	const buttons = [];
	for (const side of ['L', 'R']) {
		for (const row of ROWS) {
			system[side][row].forEach((pair, i) => {
				const [push, pull] = pair.split('/');
				buttons.push({
					id: `${side}-${row}-${i + 1}`,
					side,
					row,
					col: i + 1,
					push,
					pull,
					pushMidi: noteToMidi(push),
					pullMidi: noteToMidi(pull),
				});
			});
		}
	}
	return buttons;
}
