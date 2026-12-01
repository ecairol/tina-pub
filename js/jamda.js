// Loads tunes from the public API of Jam-da (jamda.app). The API allows any origin.

export function parseJamdaUrl(text) {
	const m = (text || '').trim().match(/jamda\.app\/(?:[a-z]{2}\/)?songs\/([a-z0-9-]+)\/?(?:[^#]*#setting(\d+))?/i);
	return m ? { site: 'jamda', id: m[1].toLowerCase(), setting: m[2] ? Number(m[2]) : null } : null;
}

export async function fetchJamdaTune(slug, signal) {
	const res = await fetch(`https://api.jamda.app/v1/public/tunes/${encodeURIComponent(slug)}`, { signal });
	if (!res.ok) {
		throw new Error(res.status === 404 ? 'not-found' : res.status === 403 ? 'closed' : 'http');
	}
	const d = await res.json();
	if (!Array.isArray(d.settings) || !d.settings.length) {
		throw new Error('empty');
	}
	return {
		site: 'jamda',
		id: d.slug || slug,
		name: d.title || 'Untitled',
		type: d.type || '',
		url: d.url || jamdaPage(slug),
		settings: d.settings.map((x, i) => ({
			id: i + 1,
			key: x.key || '',
			abc: x.abc || '',
			member: x.source?.name || '',
			year: '',
			source: x.source?.name ? { name: x.source.name, url: x.source.url || '' } : null,
			licence: x.licence?.code ? { code: x.licence.code, url: x.licence.url || '' } : null,
		})),
	};
}

export const jamdaPage = (slug) => `https://jamda.app/songs/${slug}/`;

export const jamdaUrl = (tune, setting) => `${tune.url || jamdaPage(tune.id)}${setting && tune.settings.length > 1 ? `#setting${setting.id}` : ''}`;

export const jamdaAbc = (tune, setting) => setting.abc.replace(/\r/g, '').trim();
