// Groups ABC tokens into measures, and orders measures for playback.

export function buildMeasures(tokens) {
	const measures = [];
	const fresh = () => ({ items: [], ending: '', repStart: false, repEnd: false });
	let cur = fresh();
	for (const t of tokens) {
		if (t.type === 'bar') {
			const closesRepeat = t.text.startsWith(':');
			const opensRepeat = t.text.endsWith(':');
			if (cur.items.length) {
				cur.repEnd = closesRepeat;
				cur.endBar = t.text;
				measures.push(cur);
			} else if (closesRepeat && measures.length) {
				measures[measures.length - 1].repEnd = true;
			}
			const repStart = cur.items.length ? false : cur.repStart;
			cur = fresh();
			cur.repStart = opensRepeat || repStart;
		} else if (t.type === 'ending') {
			cur.ending = t.text;
		} else {
			cur.items.push(t);
		}
	}
	if (cur.items.length) {
		measures.push(cur);
	}
	return measures;
}

// Bar numbers count full bars, so a short first bar (a pickup) gets no number.
export function numberBars(measures) {
	const length = (m) => m.items.reduce((sum, item) => sum + item.dur, 0);
	const pickup = measures.length > 1 && length(measures[0]) < length(measures[1]);
	measures.forEach((m, i) => {
		m.number = pickup ? i : i + 1;
	});
}

// Split each line into the fewest equal chunks that fit the width.
export function packRows(lines, avail, widthOf, gap = 0) {
	const rows = [];
	for (const items of lines) {
		const n = items.length;
		for (let k = 1; k <= n; k++) {
			const size = Math.ceil(n / k);
			const chunks = [];
			for (let i = 0; i < n; i += size) {
				chunks.push(items.slice(i, i + size));
			}
			const fits = chunks.every((c) => c.reduce((s, m) => s + widthOf(m), 0) + gap * (c.length - 1) <= avail);
			if (fits || k === n) {
				rows.push(...chunks);
				break;
			}
		}
	}
	return rows;
}

const DOUBLE_BAR = /\|\]|\|\||\[\|/;

// Unfolds repeats and 1st/2nd endings into the order the measures are played.
export function playOrder(measures) {
	const order = [];
	const done = new Set();
	let start = 0;
	let pass = 1;
	let ending = '';
	let firstLength = 0;
	let count = 0;
	const closeSection = (i) => {
		pass = 1;
		ending = '';
		start = i + 1;
	};
	for (let i = 0; i < measures.length; i++) {
		const m = measures[i];
		if (m.repStart && pass === 1) {
			start = i;
		}
		if (m.ending) {
			ending = m.ending;
			count = 0;
		}
		if (!ending || ending === String(pass)) {
			order.push(m);
		}
		count++;
		if (ending === '1') {
			firstLength = count;
		}
		if (m.repEnd && !done.has(i)) {
			done.add(i);
			pass = 2;
			ending = '';
			i = start - 1;
		} else if (m.repEnd && ending !== '1') {
			closeSection(i);
		} else if (ending && ending !== '1' && (DOUBLE_BAR.test(m.endBar || '') || measures[i + 1]?.repStart || count >= firstLength)) {
			closeSection(i);
		}
	}
	return order;
}
