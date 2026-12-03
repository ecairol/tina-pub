import { fail, readForm, isEmail } from '../_form.js';
import { saveForm, TABLE } from '../_db.js';

// Saves a "Keep me up to date" sign-up. The first sign-up of an email stays: a later one changes nothing.
export async function POST(request, { env }) {
	const form = await readForm(request);
	if (form.reply) {
		return form.reply;
	}
	const name = form.text('name', 100);
	const email = form.text('email', 254).toLowerCase();
	const source = form.text('source', 40);
	if (!name || !isEmail(email)) {
		return fail('invalid', 422);
	}
	return saveForm(env.DB, { form: 'subscribe', ipHash: form.ipHash, perDay: 500 }, async () => {
		// SELECT, then INSERT: the same SQL works in MySQL and in SQLite.
		if (await env.DB.prepare(`SELECT email FROM ${TABLE.subscribers} WHERE email = ?`).bind(email).first()) {
			return null;
		}
		await env.DB.prepare(`INSERT INTO ${TABLE.subscribers} (name, email, source) VALUES (?, ?, ?)`).bind(name, email, source).run();
		return email;
	});
}
