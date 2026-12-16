import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTuneLink, shareQuery, parseShareQuery } from '../public/js/sources/index.js';
import { settingAbc, keyField, searchTune, looksLikeLink } from '../public/js/sources/thesession.js';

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

test('looksLikeLink tells a web address from a tune name', () => {
	assert.equal(looksLikeLink('https://example.com/tunes/1'), true);
	assert.equal(looksLikeLink('example.com/tunes/1'), true);
	assert.equal(looksLikeLink('A Slip Of A Thing'), false);
	assert.equal(looksLikeLink("The Bride's A Bonny Wee Thing"), false);
});

test('searchTune returns the first match of The Session search', async (t) => {
	const urls = [];
	t.mock.method(globalThis, 'fetch', async (url) => {
		urls.push(url);
		const tunes = url.includes('zzqq') ? [] : [{ id: 20793, name: 'A Slip Of A Thing' }];
		return { ok: true, json: async () => ({ tunes }) };
	});
	assert.equal(await searchTune(' A Slip Of A Thing '), 20793);
	assert.match(urls[0], /\/tunes\/search\?q=A%20Slip%20Of%20A%20Thing&format=json/);
	await assert.rejects(searchTune('zzqq'), /no-match/);
});

test('shareQuery and parseShareQuery name the same tune and version', () => {
	assert.equal(shareQuery({ id: 475 }, 2), '?id=475&version=2');
	assert.deepEqual(parseShareQuery('?id=475&version=2'), { text: 'https://thesession.org/tunes/475', version: 2 });
	assert.deepEqual(parseShareQuery(shareQuery({ id: 'the-lisnagun' }, 1)), { text: 'https://jamda.app/songs/the-lisnagun/', version: 1 });
});

test('parseShareQuery reads a tune name and ignores bad values', () => {
	assert.deepEqual(parseShareQuery('?s=the+red+haired+boy'), { text: 'the red haired boy', version: null });
	assert.deepEqual(parseShareQuery('?id=475&version=x'), { text: 'https://thesession.org/tunes/475', version: null });
	assert.equal(parseShareQuery('?id=../evil'), null);
	assert.equal(parseShareQuery(''), null);
});
