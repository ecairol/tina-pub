import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from '../scripts/lib/d1-sqlite.js';
import { functionRoutes, matchRoute } from '../scripts/lib/site.js';
import { POST as subscribe } from '../functions/api/subscribe.js';
import { POST as contact } from '../functions/api/contact.js';

const SITE = { 'Content-Type': 'application/json', Origin: 'https://tina.pub' };
const post = (body, headers = SITE) => new Request('http://localhost/api', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
const from = (ip) => ({ ...SITE, 'X-Forwarded-For': ip });
const hello = { name: 'Ana', email: 'ana@example.com', message: 'Hello' };
const tables = async (env) => (await env.DB.prepare('SELECT name FROM sqlite_master WHERE type = ?').bind('table').all()).results;

test('the file router maps functions/ to routes and skips helpers', () => {
	const routes = functionRoutes(new URL('../functions', import.meta.url).pathname);
	assert.ok(matchRoute(routes, '/api/subscribe'));
	assert.ok(matchRoute(routes, '/api/contact'));
	assert.equal(matchRoute(routes, '/_form'), null);
});

test('subscribe keeps the first sign-up of an email', async () => {
	const env = { DB: createD1(':memory:') };
	assert.equal((await subscribe(post({ name: 'Ana', email: 'Ana@Example.com', source: 'tunes' }), { env })).status, 200);
	assert.equal((await subscribe(post({ name: 'Not Ana', email: 'ana@example.com', source: 'chords' }), { env })).status, 200);
	const { results } = await env.DB.prepare('SELECT * FROM tp_subscribers').all();
	assert.equal(results.length, 1);
	assert.equal(results[0].name, 'Ana');
	assert.equal(results[0].source, 'tunes');
});

test('subscribe refuses a bad email and ignores bots', async () => {
	const env = { DB: createD1(':memory:') };
	assert.equal((await subscribe(post({ name: 'Ana', email: 'nope' }), { env })).status, 422);
	assert.equal((await subscribe(post({ name: 'Bot', email: 'bot@example.com', website: 'x' }), { env })).status, 200);
	assert.equal((await tables(env)).length, 0);
});

test('contact saves a message and needs all three fields', async () => {
	const env = { DB: createD1(':memory:') };
	assert.equal((await contact(post({ ...hello, message: '' }), { env })).status, 422);
	assert.equal((await contact(post(hello), { env })).status, 200);
	const row = await env.DB.prepare('SELECT * FROM tp_messages').first();
	assert.equal(row.id, 1);
	assert.equal(row.message, 'Hello');
});

test('the forms refuse posts from other sites, posts that are not JSON objects and large bodies', async () => {
	const env = { DB: createD1(':memory:') };
	const body = JSON.stringify(hello);
	assert.equal((await contact(post(body, { ...SITE, Origin: 'https://example.com' }), { env })).status, 403);
	assert.equal((await contact(post(body, { 'Content-Type': 'application/json' }), { env })).status, 403);
	assert.equal((await contact(post(body, { ...SITE, 'Content-Type': 'text/plain' }), { env })).status, 403);
	assert.equal((await contact(post('null'), { env })).status, 400);
	assert.equal((await contact(post('[1]'), { env })).status, 400);
	assert.equal((await contact(post({ ...hello, message: 'x'.repeat(20000) }), { env })).status, 413);
	assert.equal((await tables(env)).length, 0);
	assert.equal((await contact(post(body, { ...SITE, Origin: 'http://localhost' }), { env })).status, 200);
});

test('a visitor address can save 5 posts per hour, and each save notes its address hash', async () => {
	const env = { DB: createD1(':memory:') };
	for (let i = 0; i < 5; i++) {
		assert.equal((await contact(post(hello, from('203.0.113.7')), { env })).status, 200);
	}
	assert.equal((await contact(post(hello, from('203.0.113.7')), { env })).status, 429);
	assert.equal((await contact(post(hello, from('203.0.113.8')), { env })).status, 200);
	assert.equal((await subscribe(post(hello, from('203.0.113.7')), { env })).status, 200);
	assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM tp_messages').first()).n, 6);
	const hits = (await env.DB.prepare('SELECT form, ip_hash, ref FROM tp_form_hits ORDER BY id').all()).results;
	assert.equal(hits.length, 7);
	assert.match(hits[0].ip_hash, /^[0-9a-f]{32}$/);
	assert.equal(hits[0].ref, '1');
	assert.notEqual(hits[5].ip_hash, hits[0].ip_hash);
	assert.deepEqual({ ...hits[6] }, { form: 'subscribe', ip_hash: hits[0].ip_hash, ref: 'ana@example.com' });
});

test('contact stops at 200 messages per day', async () => {
	const env = { DB: createD1(':memory:') };
	for (let i = 0; i < 200; i++) {
		assert.equal((await contact(post(hello, from(`198.51.100.${i}`)), { env })).status, 200);
	}
	assert.equal((await contact(post(hello, from('192.0.2.1')), { env })).status, 429);
	assert.equal((await contact(post(hello), { env })).status, 429);
	assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM tp_messages').first()).n, 200);
});

test('a database error gives a plain 500', async () => {
	const env = { DB: { prepare: () => ({ bind: () => ({ first: () => Promise.reject(new Error('down')), run: () => Promise.reject(new Error('down')) }), run: () => Promise.reject(new Error('down')) }) } };
	const log = console.error;
	console.error = () => {};
	const res = await contact(post(hello), { env });
	console.error = log;
	assert.equal(res.status, 500);
	assert.deepEqual(await res.json(), { error: 'server' });
});
