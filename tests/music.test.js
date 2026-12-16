import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseABC } from '../public/js/music/abc.js';
import { SYSTEMS, buildButtons } from '../public/js/music/layouts.js';
import { STYLES, buildIndex, solve, fingerOf, isReach } from '../public/js/music/fingering.js';
import { keyChords, chordVoicings, voicingKey } from '../public/js/music/chords.js';
import { buildMeasures, playOrder } from '../public/js/music/measures.js';
import { scaleAbc, scaleForKey } from '../public/js/music/scales.js';
import { transposeKey, transposeTune } from '../public/js/music/transpose.js';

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

test('transposeKey picks the spelling with the fewest sharps or flats', () => {
	assert.equal(transposeKey('D', 1), 'Eb');
	assert.equal(transposeKey('G', -1), 'F#');
	assert.equal(transposeKey('Ador', 1), 'Bbdor');
	assert.equal(transposeKey('Em', -1), 'D#m');
	assert.equal(transposeKey('none', 1), 'none');
});

test('transposeTune moves each note and respells it in the new key', () => {
	const tune = transposeTune(parseABC('K:D\nDFA'), 1);
	assert.equal(tune.key, 'Eb');
	assert.equal(tune.fromKey, 'D');
	assert.deepEqual(tune.notes.map((n) => n.midi), [63, 67, 70]);
	assert.deepEqual(tune.notes.map((n) => n.name.letter + n.name.acc + n.name.octave), ['E♭4', 'G4', 'B♭4']);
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

test('the low G chord (L4′ + L4 + L3, pull) is a voicing of G', () => {
	const buttons = buildButtons(SYSTEMS.wheatstone);
	const g = keyChords('G', 'all')[0];
	const keys = chordVoicings(g, buttons, fingerOf, (b) => isReach(b, buttons)).map((v) => voicingKey(v.notes));
	assert.ok(keys.includes('L-C-1:pull L-C-2:pull L-C-3:pull'));
});

test('one finger never holds two buttons in different rows', () => {
	const buttons = buildButtons(SYSTEMS.wheatstone);
	const reach = (b) => isReach(b, buttons);
	for (const chord of keyChords('C', 'all')) {
		for (const v of chordVoicings(chord, buttons, fingerOf, reach)) {
			const rows = new Map();
			for (const n of v.notes) {
				const key = `${n.button.side}${n.finger}`;
				assert.ok(!rows.has(key) || rows.get(key) === n.button.row, `${chord.name}: ${voicingKey(v.notes)}`);
				rows.set(key, n.button.row);
			}
		}
	}
});

test('the 40-button Wheatstone keeps the 30 buttons and adds 10 with their fingers', () => {
	const small = buildButtons(SYSTEMS.wheatstone);
	const big = buildButtons(SYSTEMS.wheatstone40);
	assert.equal(big.length, 40);
	for (const b of small) {
		const same = big.find((o) => o.id === b.id);
		assert.ok(same, b.id);
		assert.deepEqual([same.push, same.pull, same.finger, same.reach], [b.push, b.pull, b.finger, b.reach], b.id);
	}
	const of = (id) => big.find((b) => b.id === id);
	assert.deepEqual([of('L-acc-6').finger, of('L-acc-6').reach, of('L-acc-5').reach], [1, true, false]);
	assert.deepEqual([of('R-C-0').finger, of('R-C-0').reach, of('R-C-1').reach], [1, true, false]);
	assert.deepEqual([of('R-acc-6').finger, of('R-acc-6').reach], [4, true]);
	assert.deepEqual(['L-bottom-7', 'R-bottom-2', 'R-bottom-4'].map((id) => [of(id).finger, of(id).reach]), [
		[1, false],
		[1, false],
		[3, false],
	]);
});

test('the 30-button systems have no bottom row', () => {
	assert.ok(buildButtons(SYSTEMS.jeffries).every((b) => b.row !== 'bottom'));
	assert.ok(buildButtons(SYSTEMS.wheatstone).every((b) => b.row !== 'bottom'));
});

test('scaleForKey finds the scale of a K: value', () => {
	assert.equal(scaleForKey('A mixolydian').id, 'A-mixolydian');
	assert.equal(scaleForKey('Edor').id, 'E-dorian');
	assert.equal(scaleForKey('G').id, 'G-major');
	assert.equal(scaleForKey('F#m').id, 'Fs-minor');
	assert.equal(scaleForKey('Bb major'), null);
	assert.equal(scaleForKey('C# minor'), null);
	assert.equal(scaleForKey(''), null);
});
