import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createD1 } from './lib/d1-sqlite.js';
import { readConfig, functionRoutes, matchRoute } from './lib/site.js';

// Local copy of the Spacefast setup: static files from public/ with clean URLs and the sf.jsonc redirects,
// Functions from functions/, and env.DB on a local SQLite file.
const ROOT = resolve(import.meta.dirname, '..');
const PUBLIC = join(ROOT, 'public');
const PORT = Number(process.env.PORT || 4400);
const config = readConfig(join(ROOT, 'sf.jsonc'));
const routes = functionRoutes(join(ROOT, 'functions'));
const env = { ...readEnv(join(ROOT, '.env')), DB: createD1(join(ROOT, '.data', 'dev.sqlite')) };

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.ico': 'image/x-icon',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
};

function readEnv(file) {
	if (!existsSync(file)) {
		return {};
	}
	return Object.fromEntries(
		readFileSync(file, 'utf8')
			.split('\n')
			.map((line) => line.match(/^\s*([\w.]+)\s*=\s*(.*?)\s*$/))
			.filter(Boolean)
			.map(([, key, value]) => [key, value.replace(/^(['"])(.*)\1$/, '$2')])
	);
}

// "/chords" serves chords.html, "/" serves index.html, like cleanUrls on Spacefast.
function staticFile(pathname) {
	const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
	for (const candidate of [clean, `${clean}.html`, join(clean, 'index.html')]) {
		const file = join(PUBLIC, candidate);
		if (file.startsWith(PUBLIC) && existsSync(file) && statSync(file).isFile()) {
			return file;
		}
	}
	return null;
}

async function runFunction(match, req, url) {
	const mod = await import(pathToFileURL(match.file).href);
	const handler = mod[req.method] || mod.default;
	if (typeof handler !== 'function') {
		return new Response('Method not allowed', { status: 405 });
	}
	const chunks = [];
	for await (const chunk of req) {
		chunks.push(chunk);
	}
	const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
	const request = new Request(url, { method: req.method, headers: req.headers, body });
	return handler(request, { params: match.params, env, ctx: { waitUntil() {} } });
}

const server = createServer(async (req, res) => {
	const url = new URL(req.url, `http://${req.headers.host}`);
	const started = Date.now();
	let status = 200;
	try {
		const redirect = config.redirects?.find((r) => r.source === url.pathname);
		const match = matchRoute(routes, url.pathname);
		if (redirect) {
			status = redirect.status || 301;
			res.writeHead(status, { Location: redirect.destination }).end();
		} else if (match) {
			const response = await runFunction(match, req, url);
			status = response.status;
			res.writeHead(status, Object.fromEntries(response.headers));
			res.end(Buffer.from(await response.arrayBuffer()));
		} else if (url.pathname.endsWith('.html') && config.cleanUrls && staticFile(url.pathname)) {
			status = 301;
			res.writeHead(status, { Location: url.pathname.replace(/(index)?\.html$/, '') || '/' }).end();
		} else {
			const file = staticFile(url.pathname);
			status = file ? 200 : 404;
			// no-store, so a reload always picks up edited modules.
			res.writeHead(status, { 'Content-Type': file ? TYPES[extname(file)] || 'application/octet-stream' : 'text/plain', 'Cache-Control': 'no-store' });
			res.end(file ? readFileSync(file) : 'Not found');
		}
	} catch (err) {
		status = 500;
		console.error(err);
		res.writeHead(status, { 'Content-Type': 'text/plain' }).end(String(err?.stack || err));
	}
	console.log(`${status} ${req.method} ${url.pathname} ${Date.now() - started}ms`);
});

server.on('error', (err) => {
	console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Start with another port: PORT=4401 npm run dev` : err);
	process.exit(1);
});

// 127.0.0.1, so a busy IPv4 port fails loudly instead of the server answering on IPv6 only.
server.listen(PORT, '127.0.0.1', () => {
	console.log(`Tina Pub runs at http://localhost:${PORT}`);
	console.log(`Functions: ${routes.map((r) => r.pattern.source).join(', ') || 'none'}`);
	console.log('Database: .data/dev.sqlite (npm run db -- "SELECT * FROM tp_messages")');
});
