// Saves a sign-up from the "Your library is full" dialog in the Space database (MySQL behind a D1-style API).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request, { env }) {
	let body;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: 'bad-request' }, { status: 400 });
	}
	// Bots fill the hidden "website" field. Answer OK and save nothing.
	if (body.website) {
		return Response.json({ ok: true });
	}
	const name = String(body.name || '').trim().slice(0, 100);
	const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
	const source = String(body.source || '').slice(0, 40);
	if (!name || !EMAIL_PATTERN.test(email)) {
		return Response.json({ error: 'invalid' }, { status: 422 });
	}
	await env.DB.prepare('CREATE TABLE IF NOT EXISTS subscribers (email VARCHAR(254) PRIMARY KEY, name VARCHAR(100) NOT NULL, source VARCHAR(40) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)').run();
	await env.DB.prepare('INSERT INTO subscribers (email, name, source) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)').bind(email, name, source).run();
	return Response.json({ ok: true });
}
