export const $ = (sel) => document.querySelector(sel);

export const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export const outLink = (href, text) => Object.assign(document.createElement('a'), { href, textContent: text, target: '_blank', rel: 'noopener' });

export const textEl = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });
