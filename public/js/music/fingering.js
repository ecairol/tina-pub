// Costs of the two fingering styles. Lower costs win.
export const STYLES = {
	along: { row: { C: 0, G: 0.4, acc: 1.2, bottom: 1.4 }, dirChange: 0.2, rowChange: 1, sameFinger: 3 },
	across: { row: { C: 0, G: 0.2, acc: 1, bottom: 1.2 }, dirChange: 1.2, rowChange: 0, sameFinger: 3 },
};

const REACH_COST = 0.3;

export const fingerOf = (button) => button.finger;

export const isReach = (button) => button.reach;

const staticCost = (o, style) => style.row[o.button.row] + (o.reach ? REACH_COST : 0);

// For each MIDI note, every button and direction that plays it, cheapest first.
export function buildIndex(buttons, style) {
	const index = new Map();
	for (const button of buttons) {
		for (const dir of ['push', 'pull']) {
			const midi = button[`${dir}Midi`];
			if (!index.has(midi)) {
				index.set(midi, []);
			}
			index.get(midi).push({ button, dir, finger: fingerOf(button), reach: isReach(button) });
		}
	}
	for (const list of index.values()) {
		list.sort((a, b) => staticCost(a, style) - staticCost(b, style));
	}
	return index;
}

function transition(a, b, style) {
	let cost = 0;
	if (a.dir !== b.dir) {
		cost += style.dirChange;
	}
	if (a.button.row !== b.button.row) {
		cost += style.rowChange;
	}
	if (a.button.side === b.button.side && a.finger === b.finger && a.button.id !== b.button.id) {
		cost += style.sameFinger;
	}
	return cost;
}

// Viterbi over each run of playable notes: pick the button sequence with the lowest total cost.
// fixedOf(i) returns the option index the learner picked for note i, or undefined.
export function solve(notes, index, style, fixedOf = () => undefined) {
	const result = new Array(notes.length).fill(null);
	let run = [];

	const decode = (ids) => {
		const cand = ids.map((i) => {
			const all = index.get(notes[i].midi);
			const fixed = fixedOf(i);
			return fixed === undefined ? all : [all[fixed % all.length]];
		});
		let cost = cand[0].map((o) => staticCost(o, style));
		const back = [];
		for (let k = 1; k < ids.length; k++) {
			const next = [];
			const ptr = [];
			for (const o of cand[k]) {
				let best = Infinity;
				let arg = 0;
				cand[k - 1].forEach((p, j) => {
					const c = cost[j] + transition(p, o, style);
					if (c < best) {
						best = c;
						arg = j;
					}
				});
				next.push(best + staticCost(o, style));
				ptr.push(arg);
			}
			cost = next;
			back.push(ptr);
		}
		let j = cost.indexOf(Math.min(...cost));
		for (let k = ids.length - 1; k >= 0; k--) {
			result[ids[k]] = cand[k][j];
			if (k > 0) {
				j = back[k - 1][j];
			}
		}
	};

	notes.forEach((note, i) => {
		if (index.get(note.midi)?.length) {
			run.push(i);
		} else if (run.length) {
			decode(run);
			run = [];
		}
	});
	if (run.length) {
		decode(run);
	}
	return result;
}
