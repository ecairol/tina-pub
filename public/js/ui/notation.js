import { ROW_LABELS, SYSTEMS, systemRows } from '../music/layouts.js';
import { buildMeasures, numberBars, packRows } from '../music/measures.js';
import { state, noteOnly } from '../core/state.js';
import { $, esc } from '../core/dom.js';

const DIR_LABELS = {
	arrows: { push: '→←', pull: '←→' },
	words: { push: 'PUSH', pull: 'PULL' },
	none: { push: '', pull: '' },
};

const icon = (body, size = 12) =>
	`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" aria-hidden="true">${body}</svg>`;

export const ICONS = {
	cycle: icon('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>'),
	plus: icon('<path d="M12 5v14M5 12h14"/>'),
	cross: icon('<path d="m6 6 12 12M18 6 6 18"/>'),
	play: '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M6 4v16l14-8z" fill="currentColor"/></svg>',
};

const CYCLE_ICON =
	'<svg viewBox="0 0 24 24" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>';

const arrow = (d) => `<svg viewBox="0 0 28 10" width="28" height="10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="${d}"/></svg>`;

export const ARROWS = {
	push: arrow('M1 5h9M7 2l3 3-3 3M27 5h-9M21 2l-3 3 3 3'),
	pull: arrow('M11 5H2M5 2 2 5l3 3M17 5h9M23 2l3 3-3 3'),
};

// X for push (close) and a circle for pull (open).
export const SYMBOLS = {
	push: '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="m2 2 8 8M10 2 2 10"/></svg>',
	pull: '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="6" cy="6" r="5"/></svg>',
};

const REACH_MARK = '<span class="reach" title="Stretch to reach this button">′</span>';
const LANE = { acc: 1, C: 2, G: 3, bottom: 4 };
const FINGER_NAMES = { 1: 'index', 2: 'middle', 3: 'ring', 4: 'pinky' };

// Pixel sizes. They must match the card and measure sizes in style.css.
const UNIT = 44;
export const CARD = 40;
export const MEASURE_EXTRA = 18;
const GUTTER = 88;

// The lane-name column of a container. CSS can hide it per container by setting --gutter to 0.
export const gutterWidth = (el = document.documentElement) => {
	if (noteOnly()) {
		return 0;
	}
	const width = parseFloat(getComputedStyle(el).getPropertyValue('--gutter'));
	return Number.isNaN(width) ? GUTTER : width;
};
// "Only note" puts every card in one lane with no lane names.
export const laneOf = (row) => (noteOnly() ? 1 : LANE[row]);
export const lanes = () => systemRows(SYSTEMS[state.system]);
export const laneLines = () => (noteOnly() ? ['acc'] : lanes()).map((r, i) => `<div class="lane-line" style="grid-row:${i + 1}"></div>`).join('');
export const gutterHtml = () => `<div class="gutter">${lanes().map((r) => `<span class="gutter-${r}">${ROW_LABELS[r]}</span>`).join('')}</div>`;

export function pitchHtml(name) {
	return `${name.letter}${name.acc}<sub>${name.octave}</sub>`;
}

// For example "Left hand, middle finger, push".
export function fingerTitle(side, finger, reach, dir) {
	const name = FINGER_NAMES[finger] ? `${FINGER_NAMES[finger]} finger` : `finger ${finger}`;
	return `${side === 'L' ? 'Left' : 'Right'} hand, ${name}${reach ? ' (stretch)' : ''}, ${dir}`;
}

// The inside of a card: the small note name, the hand and finger (L1, R4′), and the bellows direction.
export function cardBody(name, finger, reach, side, dir, style = state.dirStyle) {
	if (style === 'none') {
		return `<span class="note-only">${pitchHtml(name)}</span>`;
	}
	const pitch = `<span class="pitch">${pitchHtml(name)}</span>`;
	const handFinger = `<span class="tab"><span class="hand-${side}">${side}</span>${finger}${reach ? REACH_MARK : ''}</span>`;
	const marks = { arrows: ARROWS, symbols: SYMBOLS };
	const mark = marks[style] ? marks[style][dir] : DIR_LABELS[style][dir];
	return `${pitch}${handFinger}<span class="dir dir-${style}" aria-label="${dir}">${mark}</span>`;
}

// Neighbour cards in the same lane and bellows direction join into one block. "Only note" keeps them apart.
export function joinClass(left, right) {
	return noteOnly() ? '' : `${left ? ' join-l' : ''}${right ? ' join-r' : ''}`;
}

const colWidth = (item) => Math.max(Math.round(item.dur * UNIT), CARD + 4);
const measureWidth = (m) => m.items.reduce((sum, item) => sum + colWidth(item), 0) + MEASURE_EXTRA;

// A card joins the next one when no hold line sits between them.
function tuneJoins(items) {
	const key = (item) => {
		const choice = item.type === 'note' && state.result[item.idx];
		return choice ? `${choice.button.row}:${choice.dir}` : null;
	};
	return items.map((item, i) => {
		const k = key(item);
		const prev = items[i - 1];
		const next = items[i + 1];
		const left = Boolean(k && prev && colWidth(prev) === CARD + 4 && key(prev) === k);
		const right = Boolean(k && next && colWidth(item) === CARD + 4 && key(next) === k);
		return joinClass(left, right);
	});
}

function cellHtml(item, col, join = '') {
	const hold = item.dur > 1 ? '<span class="hold"></span>' : '';
	if (item.type === 'rest') {
		return `<div class="cell cell-rest" style="grid-column:${col};grid-row:1/-1"><span class="rest-mark">rest</span></div>`;
	}
	const choice = state.result[item.idx];
	const pitch = `<span class="pitch">${pitchHtml(item.name)}</span>`;
	if (!choice) {
		const missing = noteOnly() ? '' : ' missing';
		return `<div class="cell" style="grid-column:${col};grid-row:1/-1">
			<span class="card${missing}" data-midi="${item.midi}" title="${noteOnly() ? '' : 'No button plays this note'}">${noteOnly() ? cardBody(item.name) : `${pitch}<span class="tab">?</span>`}</span>${hold}</div>`;
	}
	const { button, dir, finger, reach } = choice;
	if (noteOnly()) {
		return `<div class="cell" style="grid-column:${col};grid-row:${laneOf(button.row)}">
			<span class="card" data-i="${item.idx}" data-btn="${button.id}" data-dir="${dir}" data-midi="${item.midi}">${cardBody(item.name)}</span>${hold}</div>`;
	}
	const count = state.index.get(item.midi).length;
	const cycles = count > 1;
	const picked = state.overrides.has(item.idx) ? ' picked' : '';
	const title = `${fingerTitle(button.side, finger, reach, dir)}${cycles ? `. ${count} buttons play this note. Click for another.` : ''}`;
	// The whole column behind the card is a click target too, so the learner can click any lane to move the note.
	const hit = cycles ? `<div class="col-hit" data-i="${item.idx}" style="grid-column:${col};grid-row:1/-1" title="Click to use another button"></div>` : '';
	return `${hit}<div class="cell" style="grid-column:${col};grid-row:${laneOf(button.row)}">
		<span class="card${picked}${join}${cycles ? ' clickable' : ''}" data-i="${item.idx}" data-btn="${button.id}" data-dir="${dir}" data-midi="${item.midi}" title="${title}">
			${cardBody(item.name, finger, reach, button.side, dir)}${cycles ? `<span class="alts">${CYCLE_ICON}</span>` : ''}
		</span>${hold}</div>`;
}

function measureHtml(m) {
	const cols = m.items.map((item) => `${colWidth(item)}px`).join(' ');
	const barNo = m.number ? `<span class="bar-no">${m.number}</span>` : '';
	const joins = tuneJoins(m.items);
	const cells = m.items.map((item, i) => cellHtml(item, i + 1, joins[i])).join('');
	const ending = m.ending ? `<span class="ending">${esc(m.ending)}.</span>` : '';
	const cls = ['measure', m.repStart && 'rep-start', m.repEnd && 'rep-end', m.final && 'final'].filter(Boolean).join(' ');
	return `<div class="${cls}" style="grid-template-columns:${cols}">${ending}${barNo}${laneLines()}${cells}</div>`;
}

export function renderTune(tune) {
	const avail = $('#output').clientWidth - gutterWidth($('#output'));
	const lines = tune.lines.map(buildMeasures);
	numberBars(lines.flat());
	const rows = packRows(lines, avail, measureWidth);
	const gutter = gutterHtml();
	return rows
		.map((row, r) => {
			const last = r === rows.length - 1;
			const bars = row.map((m, i) => measureHtml({ ...m, number: i ? 0 : m.number, final: last && i === row.length - 1 && !m.repEnd })).join('');
			return `<div class="system">${gutter}<div class="measures">${bars}</div></div>`;
		})
		.join('');
}

export function renderKeyboard(buttons) {
	const label = (n) => n.replace('#', '♯').replace(/b(\d)/, '♭$1');
	const key = (b) => `<div class="key row-${b.row}" data-btn="${b.id}" title="${ROW_LABELS[b.row]}, column ${b.col}">
						<span class="k-half k-push" data-midi="${b.pushMidi}">${label(b.push)}</span>
						<span class="k-half k-pull" data-midi="${b.pullMidi}">${label(b.pull)}</span>
					</div>`;
	const side = (s) => {
		const own = buttons.filter((b) => b.side === s);
		const first = Math.min(...own.map((b) => b.col));
		const rows = lanes().map((row) => {
			let next = first;
			let keys = '';
			for (const b of own.filter((o) => o.row === row)) {
				keys += '<div class="key-gap"></div>'.repeat(b.col - next) + key(b);
				next = b.col + 1;
			}
			return `<div class="krow krow-${row}">${keys}</div>`;
		});
		return `<div class="kside kside-${s}"><div class="kside-label hand-${s}">${s === 'L' ? 'Left (L)' : 'Right (R)'}</div>${rows.join('')}</div>`;
	};
	return side('L') + side('R');
}
