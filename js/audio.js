const BASE = 'https://gleitz.github.io/midi-js-soundfonts';

export const INSTRUMENTS = {
	harmonica: { label: 'Harmonica', path: 'FluidR3_GM/harmonica-mp3' },
	musyngkite: { label: 'Accordion (MusyngKite)', path: 'MusyngKite/accordion-mp3' },
	bandoneon: { label: 'Bandoneon', path: 'FluidR3_GM/tango_accordion-mp3' },
};

const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

let ctx = null;
let voices = [];
let instrument = 'harmonica';
let latest = 0;
const buffers = new Map();

const sampleUrl = (id, midi) => `${BASE}/${INSTRUMENTS[id].path}/${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}.mp3`;

// Browsers keep audio suspended until a click or key press, so this must run from a user gesture.
export function unlock() {
	if (!ctx) {
		const AC = window.AudioContext || window.webkitAudioContext;
		if (!AC) {
			return Promise.resolve(false);
		}
		ctx = new AC();
	}
	return ctx.state === 'running' ? Promise.resolve(true) : ctx.resume().then(() => ctx.state === 'running');
}

export function isReady() {
	return Boolean(ctx && ctx.state === 'running');
}

export function setInstrument(id) {
	instrument = INSTRUMENTS[id] ? id : 'harmonica';
}

function load(id, midi) {
	const key = `${id}:${midi}`;
	if (!buffers.has(key)) {
		const promise = fetch(sampleUrl(id, midi))
			.then((res) => {
				if (!res.ok) {
					throw new Error(`HTTP ${res.status}`);
				}
				return res.arrayBuffer();
			})
			.then((data) => ctx.decodeAudioData(data))
			.catch(() => {
				buffers.delete(key);
				return null;
			});
		buffers.set(key, promise);
	}
	return buffers.get(key);
}

export function preload(midis) {
	if (!ctx) {
		return Promise.resolve();
	}
	return Promise.all([...midis].map((midi) => load(instrument, midi)));
}

function release(t) {
	for (const { out, src } of voices) {
		out.gain.cancelScheduledValues(t);
		out.gain.setValueAtTime(out.gain.value, t);
		out.gain.linearRampToValueAtTime(0, t + 0.04);
		try {
			src.stop(t + 0.05);
		} catch {}
	}
	voices = [];
}

export function stop() {
	latest++;
	if (ctx) {
		release(ctx.currentTime);
	}
}

// Starts all notes at the same moment and cuts any notes that still sound.
export function playChord(midis, length = 0.5, gain = 1) {
	if (!isReady() || !midis.length) {
		return;
	}
	const token = ++latest;
	Promise.all(midis.map((midi) => load(instrument, midi))).then((loaded) => {
		if (token !== latest) {
			return;
		}
		const t = ctx.currentTime;
		release(t);
		const level = (0.8 * gain) / Math.sqrt(midis.length);
		for (const buffer of loaded.filter(Boolean)) {
			const src = ctx.createBufferSource();
			src.buffer = buffer;
			const out = ctx.createGain();
			out.gain.setValueAtTime(level, t);
			out.gain.setValueAtTime(level, t + length);
			out.gain.linearRampToValueAtTime(0, t + length + 0.15);
			src.connect(out).connect(ctx.destination);
			src.start(t);
			src.stop(t + length + 0.2);
			voices.push({ out, src });
		}
	});
}

export function play(midi, length = 0.5) {
	playChord([midi], length);
}
