import { fail, readForm, isEmail } from '../_form.js';
import { saveForm, TABLE } from '../_db.js';

// Saves a message from the Contact page.
export async function POST(request, { env }) {
	const form = await readForm(request);
	if (form.reply) {
		return form.reply;
	}
	const name = form.text('name', 100);
	const email = form.text('email', 254).toLowerCase();
	const message = form.text('message', 5000);
	if (!name || !message || !isEmail(email)) {
		return fail('invalid', 422);
	}
	return saveForm(env.DB, { form: 'contact', ipHash: form.ipHash, perDay: 200 }, async () => {
		const result = await env.DB.prepare(`INSERT INTO ${TABLE.messages} (name, email, message) VALUES (?, ?, ?)`).bind(name, email, message).run();
		return result?.meta?.last_row_id ?? '';
	});
}
