export const $ = (sel) => document.querySelector(sel);

export const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export function isWebUrl(href) {
	try {
		return ['https:', 'http:'].includes(new URL(href).protocol);
	} catch {
		return false;
	}
}

// Tune sites send link addresses. Only a web address becomes a link: any other text shows as plain text.
export const outLink = (href, text) => (isWebUrl(href) ? Object.assign(document.createElement('a'), { href, textContent: text, target: '_blank', rel: 'noopener' }) : document.createTextNode(text));

export const textEl = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });
