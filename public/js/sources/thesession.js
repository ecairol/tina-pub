// Loads tunes from the public JSON API of The Session (thesession.org). The API allows any origin.

const METER_BY_TYPE = {
	reel: '4/4',
	hornpipe: '4/4',
	barndance: '4/4',
	strathspey: '4/4',
	jig: '6/8',
	'slip jig': '9/8',
	slide: '12/8',
	polka: '2/4',
	waltz: '3/4',
	mazurka: '3/4',
	'three-two': '3/2',
};

export function parseTuneUrl(text) {
	const s = (text || '').trim();
	const m = s.match(/thesession\.org\/tunes\/(\d+)(?:[^#]*#setting(\d+))?/i) || s.match(/^(\d+)$/);
	return m ? { site: 'session', id: Number(m[1]), setting: m[2] ? Number(m[2]) : null } : null;
}

// Text that looks like a web address. Any other text is a tune name to search for.
export const looksLikeLink = (text) => /^[a-z]+:\/\/|^[\w-]+(\.[\w-]+)+\//i.test((text || '').trim());

// Returns the id of the best match on The Session for a tune name. The Session sorts the results by relevance.
export async function searchTune(name, signal) {
	const res = await fetch(`https://thesession.org/tunes/search?q=${encodeURIComponent(name.trim())}&format=json&perpage=1`, { signal });
	if (!res.ok) {
		throw new Error('http');
	}
	const d = await res.json();
	if (!d.tunes?.length) {
		throw new Error('no-match');
	}
	return d.tunes[0].id;
}

export async function fetchTune(id, signal) {
	const res = await fetch(`https://thesession.org/tunes/${id}?format=json`, { signal });
	if (!res.ok) {
		throw new Error(res.status === 404 ? 'not-found' : 'http');
	}
	const d = await res.json();
	if (!Array.isArray(d.settings) || !d.settings.length) {
		throw new Error('empty');
	}
	return {
		site: 'session',
		id: d.id,
		name: d.name || 'Untitled',
		type: d.type || '',
		settings: d.settings.map((x) => ({ id: x.id, key: x.key || '', abc: x.abc || '', member: x.member?.name || '', year: (x.date || '').slice(0, 4) })),
	};
}

export const tuneUrl = (tune, setting) => `https://thesession.org/tunes/${tune.id}${setting ? `#setting${setting.id}` : ''}`;

// "Edorian" -> "E dorian", "Gmajor" -> "G major".
export const keyField = (key) => key.replace(/^([A-G][#b]?)(?=[a-z])/, '$1 ');

// The Session stores only the tune body and uses "!" as a line break.
export function settingAbc(tune, setting) {
	return [
		'X: 1',
		`T: ${tune.name}`,
		tune.type && `R: ${tune.type}`,
		`M: ${METER_BY_TYPE[tune.type] || '4/4'}`,
		'L: 1/8',
		`S: ${tuneUrl(tune, setting)}`,
		setting.member && `Z: ${setting.member}`,
		`K: ${keyField(setting.key)}`,
		setting.abc.replace(/\r/g, '').replace(/!/g, '\n').replace(/\n{2,}/g, '\n').trim(),
	]
		.filter(Boolean)
		.join('\n');
}
