// localStorage with the "concertina:" prefix. Private windows and full storage fail quietly.
const PREFIX = 'concertina:';

export const store = {
	get(key, fallback) {
		try {
			const v = localStorage.getItem(PREFIX + key);
			return v === null ? fallback : JSON.parse(v);
		} catch {
			return fallback;
		}
	},
	set(key, value) {
		try {
			localStorage.setItem(PREFIX + key, JSON.stringify(value));
		} catch {}
	},
	clearAll() {
		try {
			Object.keys(localStorage)
				.filter((key) => key.startsWith(PREFIX))
				.forEach((key) => localStorage.removeItem(key));
		} catch {}
	},
};
