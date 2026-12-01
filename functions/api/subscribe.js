import { ok, fail, readForm, isEmail } from '../_form.js';
import { ensureTable } from '../_db.js';

// Saves a "Keep me up to date" sign-up. A second sign-up with the same email updates the name.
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
	const source = form.text('source', 40);
	if (!name || !isEmail(email)) {
		return fail('invalid', 422);
	}
	await ensureTable(env.DB, 'subscribers');
	// SELECT, then UPDATE or INSERT: the same SQL works in MySQL and in SQLite.
	const known = await env.DB.prepare('SELECT email FROM subscribers WHERE email = ?').bind(email).first();
	const sql = known ? 'UPDATE subscribers SET name = ? WHERE email = ?' : 'INSERT INTO subscribers (name, email, source) VALUES (?, ?, ?)';
	await env.DB.prepare(sql).bind(...(known ? [name, email] : [name, email, source])).run();
	return ok();
}
