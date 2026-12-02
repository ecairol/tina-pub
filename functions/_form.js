// Shared helpers for the form endpoints. Files that start with "_" are never routed.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SITE_ORIGIN = 'https://tina.pub';
const MAX_BODY = 16 * 1024;

export const ok = () => Response.json({ ok: true });
export const fail = (error, status) => Response.json({ error }, { status });

// A page on another site cannot post JSON without a preflight, and these routes answer no preflight.
function fromThisSite(request) {
	const origin = request.headers.get('origin');
	const json = (request.headers.get('content-type') || '').toLowerCase().startsWith('application/json');
	return json && (origin === SITE_ORIGIN || origin === new URL(request.url).origin);
}

// The body as text, or null when it is larger than MAX_BODY.
async function readBody(request) {
	if (Number(request.headers.get('content-length')) > MAX_BODY) {
		return null;
	}
	if (!request.body) {
		return '';
	}
	const reader = request.body.getReader();
	const decoder = new TextDecoder();
	let text = '';
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) {
			return text + decoder.decode();
		}
		size += value.byteLength;
		if (size > MAX_BODY) {
			await reader.cancel();
			return null;
		}
		text += decoder.decode(value, { stream: true });
	}
}

// The header that holds the visitor address is not verified on Spacefast. With no address, only the daily limit applies.
async function ipHash(request) {
	const headers = request.headers;
	const ip = (headers.get('x-forwarded-for') || '').split(',')[0].trim() || headers.get('x-real-ip') || headers.get('cf-connecting-ip') || '';
	if (!ip) {
		return '';
	}
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
	return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

// Reads a JSON form post. Returns { reply } when the request must stop here, or { text, ipHash } for a real post.
export async function readForm(request) {
	if (!fromThisSite(request)) {
		return { reply: fail('forbidden', 403) };
	}
	const raw = await readBody(request);
	if (raw === null) {
		return { reply: fail('too-large', 413) };
	}
	let body = null;
	try {
		body = JSON.parse(raw);
	} catch {}
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		return { reply: fail('bad-request', 400) };
	}
	// Bots fill the hidden "website" field. Answer OK and save nothing.
	if (body.website) {
		return { reply: ok() };
	}
	const text = (key, max) => (typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '');
	return { text, ipHash: await ipHash(request) };
}

export const isEmail = (s) => EMAIL_PATTERN.test(s);
