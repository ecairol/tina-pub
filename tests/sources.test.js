import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTuneLink } from '../public/js/sources/index.js';
import { settingAbc, keyField } from '../public/js/sources/thesession.js';

test('parseTuneLink reads The Session links', () => {
	assert.deepEqual(parseTuneLink('https://thesession.org/tunes/475'), { site: 'session', id: 475, setting: null });
	assert.deepEqual(parseTuneLink('thesession.org/tunes/475#setting13361'), { site: 'session', id: 475, setting: 13361 });
	assert.deepEqual(parseTuneLink('475'), { site: 'session', id: 475, setting: null });
});

test('parseTuneLink reads Jam-da links, with or without a language prefix', () => {
	assert.deepEqual(parseTuneLink('https://jamda.app/songs/the-lisnagun/'), { site: 'jamda', id: 'the-lisnagun', setting: null });
	assert.deepEqual(parseTuneLink('https://jamda.app/en/songs/emma/#setting2'), { site: 'jamda', id: 'emma', setting: 2 });
});

test('parseTuneLink refuses other text', () => {
	assert.equal(parseTuneLink('hello'), null);
	assert.equal(parseTuneLink('https://example.com/tunes/1'), null);
});

test('settingAbc builds a full ABC header for a Session setting', () => {
	const tune = { id: 30, name: 'Off to California', type: 'hornpipe', settings: [] };
	const abc = settingAbc(tune, { id: 30, key: 'Gmajor', abc: 'GA|B2!c2', member: 'Jeremy' });
	assert.match(abc, /^X: 1\nT: Off to California\nR: hornpipe\nM: 4\/4\nL: 1\/8/);
	assert.match(abc, /K: G major\nGA\|B2\nc2$/);
	assert.equal(keyField('Edorian'), 'E dorian');
});
