import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseABC } from '../public/js/music/abc.js';
import { SYSTEMS, buildButtons } from '../public/js/music/layouts.js';
import { STYLES, buildIndex, solve } from '../public/js/music/fingering.js';
import { buildMeasures, playOrder } from '../public/js/music/measures.js';
import { scaleAbc } from '../public/js/music/scales.js';

const KESH = 'X:1\nT:The Kesh\nM:6/8\nL:1/8\nK:G\n|:GAG GAB|ABA ABd|edd gdd|edB dBA|\nGAG GAB|ABA ABd|edd gdB|1 AGF G2D:|2 AGF G3||';

test('parseABC reads the header and the notes', () => {
	const tune = parseABC(KESH);
	assert.equal(tune.title, 'The Kesh');
	assert.equal(tune.meter, '6/8');
	assert.ok(tune.notes.length > 40);
});

test('every note of a G major scale gets a button on a Wheatstone', () => {
	const buttons = buildButtons(SYSTEMS.wheatstone);
	const tune = parseABC(scaleAbc('G-major', 1));
	const index = buildIndex(buttons, STYLES.along);
	const result = solve(tune.notes, index, STYLES.along);
	assert.equal(result.length, tune.notes.length);
	assert.ok(result.every(Boolean));
});

test('a looped scale drops its last tonic', () => {
	const plain = parseABC(scaleAbc('D-major', 1)).notes;
	const looped = parseABC(scaleAbc('D-major', 1, 'normal', 0, true)).notes;
	assert.equal(looped.length, plain.length - 1);
	assert.equal(looped[0].midi, plain.at(-1).midi);
	assert.notEqual(looped.at(-1).midi, looped[0].midi);
});

test('a fixed choice wins over the cheapest button', () => {
	const buttons = buildButtons(SYSTEMS.wheatstone);
	const tune = parseABC('K:C\nG');
	const index = buildIndex(buttons, STYLES.along);
	const options = index.get(tune.notes[0].midi);
	assert.ok(options.length > 1);
	const [picked] = solve(tune.notes, index, STYLES.along, () => 1);
	assert.equal(picked, options[1]);
});

test('playOrder plays the repeat and takes the second ending', () => {
	const measures = buildMeasures(parseABC(KESH).lines.flat());
	assert.equal(measures.length, 9);
	const order = playOrder(measures);
	// 8 bars with the 1st ending, then 7 bars again with the 2nd ending.
	assert.equal(order.length, 16);
	assert.equal(order[7].ending, '1');
	assert.equal(order.at(-1).ending, '2');
});
