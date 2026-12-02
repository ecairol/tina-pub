import { meterInfo } from './meter.js';

export const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LETTER_FIFTHS = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 };
const MODE_OFFSET = { maj: 0, ion: 0, mix: -1, dor: -2, m: -3, min: -3, aeo: -3, phr: -4, loc: -5, lyd: 1 };
const ACCIDENTALS = { '^^': 2, '^': 1, '=': 0, _: -1, __: -2 };
const TUPLET_TIME = { 2: 3, 3: 2, 4: 3, 5: 2, 6: 2, 7: 2, 8: 3, 9: 2 };
const DECORATIONS = '~.HLMOPSTRJuv';

// Sharps (positive) or flats (negative) in the signature of a K: value, or null when it names no key.
export function keyFifths(k) {
	const m = (k || '').trim().match(/^([A-G])([#b]?)\s*([A-Za-z]*)/);
	if (!m) {
		return null;
	}
	const modeStr = m[3].toLowerCase();
	const mode = modeStr === 'm' ? 'm' : modeStr.slice(0, 3) || 'maj';
	return LETTER_FIFTHS[m[1]] + (m[2] === '#' ? 7 : m[2] === 'b' ? -7 : 0) + (MODE_OFFSET[mode] ?? 0);
}

export function keySignature(k) {
	const fifths = keyFifths(k);
	if (fifths === null) {
		return {};
	}
	const sig = {};
	for (let i = 0; i < Math.min(Math.abs(fifths), 7); i++) {
		if (fifths > 0) {
			sig['FCGDAEB'[i]] = 1;
		} else {
			sig['BEADGCF'[i]] = -1;
		}
	}
	return sig;
}

function parseLength(numStr, slashes, denStr) {
	const num = numStr ? Number(numStr) : 1;
	if (!slashes) {
		return num;
	}
	const den = denStr ? Number(denStr) : 2 ** slashes.length;
	return num / den;
}

function parseFraction(text) {
	const m = text.match(/^\s*(\d+)\s*\/\s*(\d+)/);
	return m ? Number(m[1]) / Number(m[2]) : null;
}

function parseTempo(value) {
	const m = value.match(/(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)/);
	if (m) {
		return { unit: Number(m[1]) / Number(m[2]), bpm: Number(m[3]) };
	}
	const plain = value.match(/^\s*(\d+)\s*$/);
	return plain ? { unit: null, bpm: Number(plain[1]) } : null;
}

export function noteName(letter, alter, octave) {
	const acc = { 2: '𝄪', 1: '♯', 0: '', '-1': '♭', '-2': '𝄫' }[alter] ?? '';
	return { letter, acc, octave };
}

export function parseABC(text) {
	const tune = { title: '', key: '', meter: '', unit: null, tempo: null, lines: [], notes: [] };
	const st = { keySig: {}, barAcc: {}, tupletLeft: 0, tupletFactor: 1, brokenNext: 1 };

	for (const raw of text.replace(/\r/g, '').split('\n')) {
		const line = raw.replace(/(^|[^\\])%.*$/, '$1').trim();
		if (!line) {
			continue;
		}
		const field = line.match(/^([A-Za-z]):\s*(.*)$/);
		if (field) {
			const [, name, value] = field;
			if (name === 'T' && !tune.title) {
				tune.title = value;
			} else if (name === 'K') {
				tune.key = value;
				st.keySig = keySignature(value);
			} else if (name === 'M') {
				tune.meter = value;
			} else if (name === 'L') {
				tune.unit = parseFraction(value);
			} else if (name === 'Q') {
				tune.tempo = parseTempo(value);
			}
			continue;
		}
		tune.lines.push(parseMusicLine(line, st, tune.notes));
	}
	// ABC default unit: 1/16 for meters shorter than 3/4, else 1/8.
	tune.unit ??= (meterInfo(tune.meter)?.bar ?? 1) < 0.75 ? 1 / 16 : 1 / 8;
	if (tune.tempo && tune.tempo.unit === null) {
		tune.tempo.unit = tune.unit;
	}
	return tune;
}

function parseMusicLine(s, st, allNotes) {
	const tokens = [];
	let i = 0;
	let lastNote = null;

	const pushNote = (note) => {
		note.dur *= st.brokenNext;
		st.brokenNext = 1;
		if (st.tupletLeft > 0) {
			note.dur *= st.tupletFactor;
			st.tupletLeft--;
		}
		tokens.push(note);
		lastNote = note;
		if (note.type === 'note') {
			note.idx = allNotes.length;
			allNotes.push(note);
		}
	};

	const readNote = (str) => {
		const m = str.match(/^(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)(\d*)(\/*)(\d*)/);
		if (!m) {
			return null;
		}
		const [all, acc, l, marks, num, slashes, den] = m;
		const letter = l.toUpperCase();
		let octave = l === letter ? 4 : 5;
		for (const ch of marks) {
			octave += ch === "'" ? 1 : -1;
		}
		const barKey = letter + octave;
		let alter;
		if (acc !== undefined) {
			alter = ACCIDENTALS[acc];
			st.barAcc[barKey] = alter;
		} else if (barKey in st.barAcc) {
			alter = st.barAcc[barKey];
		} else {
			alter = st.keySig[letter] || 0;
		}
		return {
			len: all.length,
			note: {
				type: 'note',
				abc: all,
				midi: 12 * (octave + 1) + SEMI[letter] + alter,
				name: noteName(letter, alter, octave),
				dur: parseLength(num, slashes, den),
			},
		};
	};

	while (i < s.length) {
		const rest = s.slice(i);
		const c = s[i];

		if (c === ' ' || c === '\t') {
			i++;
			continue;
		}
		if (c === '"' || c === '!' || c === '+') {
			const j = s.indexOf(c, i + 1);
			i = j < 0 ? s.length : j + 1;
			continue;
		}
		if (c === '{') {
			const j = s.indexOf('}', i);
			i = j < 0 ? s.length : j + 1;
			continue;
		}

		const inline = rest.match(/^\[([A-Za-z]):([^\]]*)\]/);
		if (inline) {
			if (inline[1] === 'K') {
				st.keySig = keySignature(inline[2]);
			}
			i += inline[0].length;
			continue;
		}

		const bar = rest.match(/^(:*(\[\||\|)[|\]]*:*|::)/);
		if (bar) {
			tokens.push({ type: 'bar', text: bar[0] });
			st.barAcc = {};
			i += bar[0].length;
			const ending = s.slice(i).match(/^\s*\[?(\d)/);
			if (ending) {
				tokens.push({ type: 'ending', text: ending[1] });
				i += ending[0].length;
			}
			continue;
		}

		const ending = rest.match(/^\[(\d)/);
		if (ending) {
			tokens.push({ type: 'ending', text: ending[1] });
			i += ending[0].length;
			continue;
		}

		const tuplet = rest.match(/^\((\d)(?::(\d)?)?(?::(\d))?/);
		if (tuplet) {
			const p = Number(tuplet[1]);
			const q = tuplet[2] ? Number(tuplet[2]) : TUPLET_TIME[p] || 2;
			st.tupletFactor = q / p;
			st.tupletLeft = tuplet[3] ? Number(tuplet[3]) : p;
			i += tuplet[0].length;
			continue;
		}

		if (c === '>' || c === '<') {
			if (lastNote) {
				lastNote.dur *= c === '>' ? 1.5 : 0.5;
			}
			st.brokenNext = c === '>' ? 0.5 : 1.5;
			i++;
			continue;
		}

		if (c === '[') {
			const j = s.indexOf(']', i);
			const body = s.slice(i + 1, j < 0 ? s.length : j);
			let k = 0;
			let top = null;
			while (k < body.length) {
				const r = readNote(body.slice(k));
				if (!r) {
					k++;
					continue;
				}
				if (!top || r.note.midi > top.midi) {
					top = r.note;
				}
				k += r.len;
			}
			i = j < 0 ? s.length : j + 1;
			const after = s.slice(i).match(/^(\d*)(\/*)(\d*)/);
			if (top) {
				if (after[0]) {
					top.dur = parseLength(after[1], after[2], after[3]);
				}
				top.abc = s.slice(s.lastIndexOf('[', i - 1), i + after[0].length);
				pushNote(top);
			}
			i += after[0].length;
			continue;
		}

		const r = readNote(rest);
		if (r) {
			pushNote(r.note);
			i += r.len;
			continue;
		}

		const rst = rest.match(/^[zx](\d*)(\/*)(\d*)/);
		if (rst) {
			pushNote({ type: 'rest', dur: parseLength(rst[1], rst[2], rst[3]) });
			i += rst[0].length;
			continue;
		}

		if (DECORATIONS.includes(c) || '()-\\yZ'.includes(c) || /\d/.test(c)) {
			i++;
			continue;
		}
		i++;
	}
	return tokens;
}
