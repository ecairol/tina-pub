import { join, resolve } from 'node:path';
import { createD1 } from './lib/d1-sqlite.js';

// Runs one SQL statement on the local dev database and prints the rows.
const sql = process.argv.slice(2).join(' ').trim();
if (!sql) {
	console.log('Usage: npm run db -- "SELECT * FROM tp_subscribers"');
	process.exit(1);
}
const db = createD1(join(resolve(import.meta.dirname, '..'), '.data', 'dev.sqlite'));
const { results } = await db.prepare(sql).all();
console.table(results);
