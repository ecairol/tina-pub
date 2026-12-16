import { parseTuneUrl, fetchTune, settingAbc, tuneUrl, keyField } from './thesession.js';
export { searchTune, looksLikeLink } from './thesession.js';
import { parseJamdaUrl, fetchJamdaTune, jamdaAbc, jamdaUrl, jamdaPage } from './jamda.js';

export { jamdaPage } from './jamda.js';

// Each tune site: its name, how to load a tune, its ABC, its link back and its key label.
export const TUNE_SITES = {
	session: { label: 'The Session', fetch: fetchTune, abc: settingAbc, url: tuneUrl, key: keyField },
	jamda: { label: 'Jam-da', fetch: fetchJamdaTune, abc: jamdaAbc, url: jamdaUrl, key: (key) => key },
};

export const siteOf = (tune) => TUNE_SITES[tune.site] || TUNE_SITES.session;

// Returns { site, id, setting } for a link to any supported site, or null.
export const parseTuneLink = (text) => parseJamdaUrl(text) || parseTuneUrl(text);

// The query of a shared tune: ?id=<tune>&version=<position in the Version select>.
export const shareQuery = (tune, version) => `?${new URLSearchParams({ id: tune.id, version })}`;

// Reads a shared link: ?id= (a number on The Session, a slug on Jam-da) or ?s=<name>. Returns the text for the link field and the version, or null.
export function parseShareQuery(search) {
	const params = new URLSearchParams(search);
	const id = (params.get('id') || '').trim();
	const version = Number(params.get('version'));
	let text = (params.get('s') || '').trim();
	if (/^\d+$/.test(id)) {
		text = tuneUrl({ id });
	} else if (/^[a-z0-9-]+$/i.test(id)) {
		text = jamdaPage(id);
	}
	return text ? { text, version: Number.isInteger(version) && version > 0 ? version : null } : null;
}
