import { store } from '../core/store.js';
import { textEl } from '../core/dom.js';

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

const RULES = {
	name: [Boolean, 'Type your name.'],
	email: [isEmail, 'Type a valid email address.'],
	message: [Boolean, 'Type a message.'],
};

// Checks the fields, posts them as JSON, and replaces the form with doneText when the server answers OK.
async function sendForm(form, { url, fields, extra = {}, doneText, failText }) {
	const status = form.querySelector('.form-status');
	const data = Object.fromEntries(new FormData(form));
	for (const name of fields) {
		data[name] = (data[name] || '').trim();
	}
	const problem = fields.find((name) => !RULES[name][0](data[name]));
	if (problem) {
		status.classList.add('is-error');
		status.textContent = RULES[problem][1];
		form.elements[problem].focus();
		return false;
	}
	const button = form.querySelector('button');
	button.disabled = true;
	status.classList.remove('is-error');
	status.textContent = 'Sending…';
	try {
		const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, ...extra }) });
		const reply = await res.json().catch(() => null);
		if (!res.ok || !reply?.ok) {
			throw new Error(String(res.status));
		}
		form.replaceChildren(textEl('p', 'form-done', doneText));
		return true;
	} catch {
		status.classList.add('is-error');
		status.textContent = failText;
		button.disabled = false;
		return false;
	}
}

const SUBSCRIBED_TEXT = 'Thank you. We will email you when new features are available.';

// Every "Keep me up to date" form on the page. One sign-up hides them all on this device.
export function initSubscribe() {
	const forms = document.querySelectorAll('.subscribe-form');
	if (store.get('subscribed', false)) {
		forms.forEach((form) => form.replaceChildren(textEl('p', 'form-done', SUBSCRIBED_TEXT)));
		return;
	}
	forms.forEach((form) =>
		form.addEventListener('submit', async (e) => {
			e.preventDefault();
			const sent = await sendForm(form, {
				url: '/api/subscribe',
				fields: ['name', 'email'],
				extra: { source: form.dataset.source },
				doneText: SUBSCRIBED_TEXT,
				failText: 'The form did not send. Try again later.',
			});
			if (sent) {
				store.set('subscribed', true);
				initSubscribe();
			}
		})
	);
}

export function initContactForm(form) {
	form.addEventListener('submit', (e) => {
		e.preventDefault();
		sendForm(form, {
			url: '/api/contact',
			fields: ['name', 'email', 'message'],
			doneText: 'Thank you for your message. I will get back to you shortly.',
			failText: 'The message did not send. Try again later.',
		});
	});
}
