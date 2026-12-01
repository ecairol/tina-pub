import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from '../scripts/lib/d1-sqlite.js';
import { functionRoutes, matchRoute } from '../scripts/lib/site.js';
import { POST as subscribe } from '../functions/api/subscribe.js';
import { POST as contact } from '../functions/api/contact.js';

const post = (body) => new Request('http://localhost/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('the file router maps functions/ to routes and skips helpers', () => {
	const routes = functionRoutes(new URL('../functions', import.meta.url).pathname);
	assert.ok(matchRoute(routes, '/api/subscribe'));
	assert.ok(matchRoute(routes, '/api/contact'));
	assert.equal(matchRoute(routes, '/_form'), null);
});

test('subscribe saves a sign-up once and updates the name', async () => {
	const env = { DB: createD1(':memory:') };
	assert.equal((await subscribe(post({ name: 'Ana', email: 'Ana@Example.com', source: 'tunes' }), { env })).status, 200);
	assert.equal((await subscribe(post({ name: 'Ana B', email: 'ana@example.com', source: 'chords' }), { env })).status, 200);
	const { results } = await env.DB.prepare('SELECT * FROM subscribers').all();
	assert.equal(results.length, 1);
	assert.equal(results[0].name, 'Ana B');
	assert.equal(results[0].source, 'tunes');
});

test('subscribe refuses a bad email and ignores bots', async () => {
	const env = { DB: createD1(':memory:') };
	assert.equal((await subscribe(post({ name: 'Ana', email: 'nope' }), { env })).status, 422);
	assert.equal((await subscribe(post({ name: 'Bot', email: 'bot@example.com', website: 'x' }), { env })).status, 200);
	const { results } = await env.DB.prepare('SELECT name FROM sqlite_master WHERE type = ?').bind('table').all();
	assert.equal(results.length, 0);
});

test('contact saves a message and needs all three fields', async () => {
	const env = { DB: createD1(':memory:') };
	assert.equal((await contact(post({ name: 'Ana', email: 'ana@example.com', message: '' }), { env })).status, 422);
	assert.equal((await contact(post({ name: 'Ana', email: 'ana@example.com', message: 'Hello' }), { env })).status, 200);
	const row = await env.DB.prepare('SELECT * FROM messages').first();
	assert.equal(row.id, 1);
	assert.equal(row.message, 'Hello');
});
