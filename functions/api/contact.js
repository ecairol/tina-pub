import { ok, fail, readForm, isEmail } from '../_form.js';
import { ensureTable } from '../_db.js';

// Saves a message from the Contact page.
export async function POST(request, { env }) {
	const form = await readForm(request);
	if (!form) {
		return fail('bad-request', 400);
	}
	if (form.bot) {
		return ok();
	}
	const name = form.text('name', 100);
	const email = form.text('email', 254).toLowerCase();
	const message = form.text('message', 5000);
	if (!name || !message || !isEmail(email)) {
		return fail('invalid', 422);
	}
	await ensureTable(env.DB, 'messages');
	await env.DB.prepare('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)').bind(name, email, message).run();
	return ok();
}
