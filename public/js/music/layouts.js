// Source: concertina.info/tina.faq/images/finger3.htm (30-button C/G charts).
// Octaves are inferred from the chart positions; the accidental-row octaves need checking on a real instrument.
// Each entry is "push/pull". Buttons are listed from column 1 to 5:
// left side from the outer end toward the bellows, right side from the bellows outward.

export const ROWS = ['acc', 'C', 'G', 'bottom'];

export const ROW_LABELS = { acc: 'Accidental', C: 'C row', G: 'G row', bottom: 'Bottom row' };

const SHARED_LEFT = {
	acc: ['E3/F3', 'A3/Bb3', 'C#4/D#4', 'A4/G4', 'G#4/Bb4'],
	C: ['C3/G3', 'G3/B3', 'C4/D4', 'E4/F4', 'G4/A4'],
};

const SHARED_RIGHT = {
	C: ['C5/B4', 'E5/D5', 'G5/F5', 'C6/A5', 'E6/B5'],
	G: ['G5/F#5', 'B5/A5', 'D6/C6', 'G6/E6', 'B6/F#6'],
};

const WHEATSTONE = {
	L: { ...SHARED_LEFT, G: ['B3/D4', 'D4/F#4', 'G4/A4', 'B4/C5', 'D5/E5'] },
	R: { ...SHARED_RIGHT, acc: ['C#5/D#5', 'A5/G5', 'G#5/Bb5', 'C#6/D#6', 'A6/F6'] },
};

// No chart gives the octaves of the 10 added buttons, so they are guesses.
const WHEATSTONE_40 = {
	L: {
		acc: [...WHEATSTONE.L.acc, 'F#4/C#5'],
		C: [...WHEATSTONE.L.C, 'Bb4/C#5'],
		G: [...WHEATSTONE.L.G, 'F5/G#5'],
		// A null is an empty place, so the bottom row lines up with the rows above it.
		bottom: [null, null, null, null, null, null, 'C4/C4'],
	},
	R: {
		acc: ['F#5/C#6', ...WHEATSTONE.R.acc, 'D7/C7'],
		C: ['F4/G4', ...WHEATSTONE.R.C],
		G: ['Bb4/C#5', ...WHEATSTONE.R.G],
		bottom: [null, null, 'D#5/A5', null, 'D6/E6'],
	},
	// Column 0 keeps the ids of the 30 shared buttons, which the PREFERRED chord voicings use.
	firstCol: { R: 0 },
	fingers: { L: [4, 4, 3, 2, 1, 1], R: [1, 1, 2, 3, 4, 4, 4] },
	buttonFingers: { 'L-bottom-7': 1, 'R-bottom-2': 1, 'R-bottom-4': 3 },
};

export const SYSTEMS = {
	wheatstone: { label: 'Wheatstone', title: 'Anglo 30-button C/G', ...WHEATSTONE },
	wheatstone40: { label: 'Wheatstone 40-button', title: 'Anglo 40-button C/G', ...WHEATSTONE_40 },
	jeffries: {
		label: 'Jeffries',
		title: 'Anglo 30-button C/G',
		L: { ...SHARED_LEFT, G: ['B3/A3', 'D4/F#4', 'G4/A4', 'B4/C5', 'D5/E5'] },
		R: { ...SHARED_RIGHT, acc: ['D#5/C#5', 'C#5/D#5', 'G#5/G5', 'C#6/Bb5', 'A6/D6'] },
	},
};

// Finger per column. 1 = index, 4 = pinky. The index finger sits nearest the bellows on both sides.
export const DEFAULT_FINGERS = {
	L: [4, 4, 3, 2, 1],
	R: [1, 2, 3, 4, 4],
};

export const systemRows = (system) => ROWS.filter((row) => system.L[row] || system.R[row]);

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
		const first = system.firstCol?.[side] ?? 1;
		const fingers = system.fingers?.[side] || DEFAULT_FINGERS[side];
		const middle = first + fingers.indexOf(3);
		const sideButtons = [];
		for (const row of systemRows(system)) {
			(system[side][row] || []).forEach((pair, i) => {
				if (!pair) {
					return;
				}
				const [push, pull] = pair.split('/');
				const col = first + i;
				const id = `${side}-${row}-${col}`;
				sideButtons.push({
					id,
					side,
					row,
					col,
					finger: system.buttonFingers?.[id] ?? fingers[i],
					push,
					pull,
					pushMidi: noteToMidi(push),
					pullMidi: noteToMidi(pull),
				});
			});
		}
		// A finger that covers two or more columns in a row stretches to each one but the column nearest the middle finger.
		for (const b of sideButtons) {
			const far = Math.abs(b.col - middle);
			b.reach = sideButtons.some((o) => o !== b && o.row === b.row && o.finger === b.finger && Math.abs(o.col - middle) < far);
		}
		buttons.push(...sideButtons);
	}
	return buttons;
}
