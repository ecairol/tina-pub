const LETTERS = 'CDEFGAB';

export const SCALES = [
	{ id: 'A-dorian', label: 'A dorian', key: 'Ador' },
	{ id: 'A-major', label: 'A major', key: 'A' },
	{ id: 'A-minor', label: 'A minor', key: 'Am' },
	{ id: 'A-mixolydian', label: 'A mixolydian', key: 'Amix' },
	{ id: 'B-dorian', label: 'B dorian', key: 'Bdor' },
	{ id: 'B-minor', label: 'B minor', key: 'Bm' },
	{ id: 'C-major', label: 'C major', key: 'C' },
	{ id: 'D-dorian', label: 'D dorian', key: 'Ddor' },
	{ id: 'D-major', label: 'D major', key: 'D' },
	{ id: 'D-minor', label: 'D minor', key: 'Dm' },
	{ id: 'D-mixolydian', label: 'D mixolydian', key: 'Dmix' },
	{ id: 'E-dorian', label: 'E dorian', key: 'Edor' },
	{ id: 'E-major', label: 'E major', key: 'E' },
	{ id: 'E-minor', label: 'E minor', key: 'Em' },
	{ id: 'E-mixolydian', label: 'E mixolydian', key: 'Emix' },
	{ id: 'F-major', label: 'F major', key: 'F' },
	{ id: 'Fs-minor', label: 'F♯ minor', key: 'F#m' },
	{ id: 'G-dorian', label: 'G dorian', key: 'Gdor' },
	{ id: 'G-major', label: 'G major', key: 'G' },
	{ id: 'G-minor', label: 'G minor', key: 'Gm' },
	{ id: 'G-mixolydian', label: 'G mixolydian', key: 'Gmix' },
];

export const DEFAULT_SCALE = 'C-major';

const MODE_NAMES = { '': 'major', maj: 'major', ion: 'major', m: 'minor', min: 'minor', aeo: 'minor', dor: 'dorian', mix: 'mixolydian' };

// The scale of a K: value, for example "A mixolydian" or "F#m", or null when the app does not have it.
export function scaleForKey(key) {
	const m = (key || '').trim().match(/^([A-G])(#?)\s*([A-Za-z]*)/);
	const mode = m && MODE_NAMES[m[3].toLowerCase().slice(0, 3)];
	return (mode && SCALES.find((s) => s.id === `${m[1]}${m[2] && 's'}-${mode}`)) || null;
}

function abcNote(step, octave) {
	const letter = LETTERS[step];
	return octave <= 4 ? letter + ','.repeat(4 - octave) : letter.toLowerCase() + "'".repeat(octave - 5);
}

export const PATTERNS = [
	{ id: 'normal', label: 'Normal (1 2 3 4…)' },
	{ id: 'groups3', label: 'Groups of 3 (1 2 3, 2 3 4…)' },
	{ id: 'groups4', label: 'Groups of 4 (1 2 3 4, 2 3 4 5…)' },
	{ id: 'thirds', label: 'Thirds (1 3, 2 4…)' },
];

function bars(notes, size) {
	const out = [];
	for (let i = 0; i < notes.length; i += size) {
		out.push(notes.slice(i, i + size).join(''));
	}
	return `|${out.join('|')}|`;
}

// Scale degrees as indexes from 0 (tonic) to top, for the way up and the way down.
function sequence(pattern, top) {
	const range = (a, b) => (a <= b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : Array.from({ length: a - b + 1 }, (_, i) => a - i));
	if (pattern === 'groups3' || pattern === 'groups4') {
		const k = pattern === 'groups3' ? 3 : 4;
		return {
			up: range(0, top - k + 1).flatMap((i) => range(i, i + k - 1)),
			down: range(top, k - 1).flatMap((i) => range(i, i - k + 1)),
			bar: k * 2,
		};
	}
	if (pattern === 'thirds') {
		return {
			up: range(0, top - 2).flatMap((i) => [i, i + 2]),
			down: range(top, 2).flatMap((i) => [i, i - 2]),
			bar: 8,
		};
	}
	return { up: range(0, top), down: range(top - 1, 0), bar: 8 };
}

// Starts on the lowest tonic from G3 up; octaveShift moves the start when that range does not fit.
// A looped scale drops its last tonic, because the next pass starts on it.
export function scaleAbc(id, octaves, patternId = 'normal', octaveShift = 0, loop = false) {
	const scale = SCALES.find((s) => s.id === id) || SCALES.find((s) => s.id === DEFAULT_SCALE);
	const pattern = PATTERNS.find((p) => p.id === patternId) || PATTERNS[0];
	let step = LETTERS.indexOf(scale.key[0]);
	let octave = (step >= LETTERS.indexOf('G') ? 3 : 4) + octaveShift;

	const degrees = [];
	for (let i = 0; i <= 7 * octaves; i++) {
		degrees.push(abcNote(step, octave));
		step++;
		if (step === 7) {
			step = 0;
			octave++;
		}
	}

	const seq = sequence(pattern.id, degrees.length - 1);
	const up = seq.up.map((i) => degrees[i]);
	const down = seq.down.map((i) => degrees[i]);
	if (loop) {
		down.pop();
	} else {
		down[down.length - 1] += '2';
	}

	const title = pattern.id === 'normal' ? `${scale.label} scale` : `${scale.label} scale, ${pattern.label.replace(/ \(.*/, '').toLowerCase()}`;
	return [`T: ${title}`, `K: ${scale.key}`, 'L: 1/8', bars(up, seq.bar), bars(down, seq.bar)].join('\n');
}
