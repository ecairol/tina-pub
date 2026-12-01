// Saves a message from the Contact page in the Space database.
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
	const message = String(body.message || '').trim().slice(0, 5000);
	if (!name || !message || !EMAIL_PATTERN.test(email)) {
		return Response.json({ error: 'invalid' }, { status: 422 });
	}
	await env.DB.prepare('CREATE TABLE IF NOT EXISTS messages (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(254) NOT NULL, message TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)').run();
	await env.DB.prepare('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)').bind(name, email, message).run();
	return Response.json({ ok: true });
}
