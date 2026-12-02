import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { isWebUrl } from '../public/js/core/dom.js';

const PUBLIC = new URL('../public/', import.meta.url);
const pages = readdirSync(PUBLIC).filter((name) => name.endsWith('.html'));
const policyOf = (html) => html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];

test('every page has the same Content Security Policy, before its first script', () => {
	const htmls = pages.map((name) => readFileSync(new URL(name, PUBLIC), 'utf8'));
	const policy = policyOf(htmls[0]);
	assert.ok(policy);
	for (const html of htmls) {
		assert.equal(policyOf(html), policy);
		assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<script'));
	}
});

test('the policy holds the hash of every inline script', () => {
	for (const name of pages) {
		const html = readFileSync(new URL(name, PUBLIC), 'utf8');
		for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
			const hash = createHash('sha256').update(code).digest('base64');
			assert.ok(policyOf(html).includes(`'sha256-${hash}'`), `${name}: the inline script changed, so put its new hash in the policy`);
		}
	}
});

test('only web addresses become links', () => {
	assert.ok(isWebUrl('https://thesession.org/tunes/475'));
	assert.ok(isWebUrl('http://example.com/'));
	assert.ok(!isWebUrl('javascript:alert(1)'));
	assert.ok(!isWebUrl('data:text/html,x'));
	assert.ok(!isWebUrl('/tunes'));
	assert.ok(!isWebUrl(''));
});
