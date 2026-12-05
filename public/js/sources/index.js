import { parseTuneUrl, fetchTune, settingAbc, tuneUrl, keyField } from './thesession.js';
export { searchTune, looksLikeLink } from './thesession.js';
import { parseJamdaUrl, fetchJamdaTune, jamdaAbc, jamdaUrl } from './jamda.js';

export { jamdaPage } from './jamda.js';

// Each tune site: its name, how to load a tune, its ABC, its link back and its key label.
export const TUNE_SITES = {
	session: { label: 'The Session', fetch: fetchTune, abc: settingAbc, url: tuneUrl, key: keyField },
	jamda: { label: 'Jam-da', fetch: fetchJamdaTune, abc: jamdaAbc, url: jamdaUrl, key: (key) => key },
};

export const siteOf = (tune) => TUNE_SITES[tune.site] || TUNE_SITES.session;

// Returns { site, id, setting } for a link to any supported site, or null.
export const parseTuneLink = (text) => parseJamdaUrl(text) || parseTuneUrl(text);
