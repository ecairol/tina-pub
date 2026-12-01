// Shared helpers for the form endpoints. Files that start with "_" are never routed.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ok = () => Response.json({ ok: true });
export const fail = (error, status) => Response.json({ error }, { status });

// Reads a JSON form post. Returns { bot: true } when the hidden "website" field is filled, or null when the body is not JSON.
export async function readForm(request) {
	let body;
	try {
		body = await request.json();
	} catch {
		return null;
	}
	if (body?.website) {
		return { bot: true };
	}
	const text = (key, max) => String(body[key] || '').trim().slice(0, max);
	return { bot: false, text };
}

export const isEmail = (s) => EMAIL_PATTERN.test(s);
