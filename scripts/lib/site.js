import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// Reads sf.jsonc. Strips comments outside strings, so URLs with "//" stay intact.
export function readConfig(file) {
	const text = readFileSync(file, 'utf8');
	let out = '';
	for (let i = 0, inString = false; i < text.length; i++) {
		const ch = text[i];
		if (inString) {
			out += ch;
			if (ch === '\\') {
				out += text[++i];
			} else if (ch === '"') {
				inString = false;
			}
		} else if (ch === '"') {
			inString = true;
			out += ch;
		} else if (ch === '/' && text[i + 1] === '/') {
			while (i < text.length && text[i] !== '\n') i++;
			out += '\n';
		} else if (ch === '/' && text[i + 1] === '*') {
			i = text.indexOf('*/', i + 2) + 1;
		} else {
			out += ch;
		}
	}
	return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}

function walk(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
}

// The Spacefast file router: functions/api/hello.js answers /api/hello. Names that start with "_" or "." are helpers.
export function functionRoutes(root) {
	return walk(root)
		.filter((file) => /\.(m?js)$/.test(file) && !/\.(test|spec)\./.test(file))
		.filter((file) => !relative(root, file).split(sep).some((part) => part.startsWith('_') || part.startsWith('.')))
		.map((file) => {
			const parts = relative(root, file).replace(/\.m?js$/, '').split(sep);
			if (parts.at(-1) === 'index') {
				parts.pop();
			}
			const keys = [];
			const source = parts
				.map((part) => {
					const rest = part.match(/^\[\.\.\.(\w+)\]$/);
					const param = part.match(/^\[(\w+)\]$/);
					if (rest) {
						keys.push('splat');
						return '(?:/(.*))?';
					}
					if (param) {
						keys.push(param[1]);
						return '/([^/]+)';
					}
					return `/${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`;
				})
				.join('');
			return { file, keys, pattern: new RegExp(`^${source || '/'}$`) };
		});
}

export function matchRoute(routes, pathname) {
	for (const route of routes) {
		const m = pathname.match(route.pattern);
		if (m) {
			return { file: route.file, params: Object.fromEntries(route.keys.map((key, i) => [key, m[i + 1] ?? ''])) };
		}
	}
	return null;
}
