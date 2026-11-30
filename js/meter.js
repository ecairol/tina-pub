// All lengths are fractions of a whole note: 1/4 is a quarter note.

export const METERS = [
	{ id: '4/4', label: '4/4 · reel, hornpipe' },
	{ id: '2/2', label: '2/2 · reel' },
	{ id: '2/4', label: '2/4 · polka' },
	{ id: '3/4', label: '3/4 · waltz, mazurka' },
	{ id: '6/8', label: '6/8 · jig' },
	{ id: '9/8', label: '9/8 · slip jig' },
	{ id: '12/8', label: '12/8 · slide' },
];

export const DEFAULT_METER = '4/4';

const BEAT_NAMES = { 0.25: '♩', 0.375: '♩.', 0.5: 'half note', 0.125: '♪', 0.1875: '♪.', 0.75: 'dotted half' };

const near = (a, b) => Math.abs(a - b) < 1e-6;

// Compound meters (6/8, 9/8, 12/8) count dotted beats of three eighth notes.
export function meterInfo(meter) {
	const m = (meter || '').trim();
	const parts = m === 'C' ? [4, 4] : m === 'C|' ? [2, 2] : m.match(/^([\d+]+)\s*\/\s*(\d+)/)?.slice(1);
	if (!parts) {
		return null;
	}
	const num = String(parts[0]).split('+').reduce((sum, n) => sum + Number(n), 0);
	const den = Number(parts[1]);
	if (!num || !den) {
		return null;
	}
	const compound = num > 3 && num % 3 === 0 && den >= 8;
	const beat = (compound ? 3 : 1) / den;
	return { bar: num / den, beat, beatsPerBar: Math.round(num / den / beat), compound };
}

export const meterOrDefault = (meter) => meterInfo(meter) || meterInfo(DEFAULT_METER);

export function beatLabel(m) {
	return BEAT_NAMES[m.beat] || `1/${Math.round(1 / m.beat)}`;
}

// The first beat of a bar sounds strongest, the other beats a little less, the notes between beats least.
export function accent(pos, m) {
	const inBeat = (pos / m.beat) % 1;
	if (near(pos % m.bar, 0) || near(pos % m.bar, m.bar)) {
		return 1.15;
	}
	return near(inBeat, 0) || near(inBeat, 1) ? 0.95 : 0.75;
}

// One bar, or two bars when a bar has fewer than 3 beats.
export function countInBeats(m) {
	return m.beatsPerBar < 3 ? m.beatsPerBar * 2 : m.beatsPerBar;
}

// One bar of a chord. Together strikes the chord on each beat.
// Arpeggio plays one note per eighth note: up in compound meters, up and down in simple meters.
export function chordBar(m, noteCount, arpeggio) {
	if (!arpeggio) {
		return Array.from({ length: m.beatsPerBar }, (_, i) => ({ beats: 1, level: accent(i * m.beat, m), note: null }));
	}
	const sub = m.beat / (m.compound ? 3 : 2);
	const up = Array.from({ length: noteCount }, (_, i) => i);
	const cycle = m.compound || noteCount < 3 ? up : [...up, ...up.slice(1, -1).reverse()];
	return Array.from({ length: Math.round(m.bar / sub) }, (_, i) => ({
		beats: sub / m.beat,
		level: accent(i * sub, m),
		note: cycle[i % cycle.length],
	}));
}
