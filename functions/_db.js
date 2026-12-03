import { ok, fail } from './_form.js';

// Every table name starts with this prefix.
const PREFIX = 'tp_';
export const TABLE = { subscribers: `${PREFIX}subscribers`, messages: `${PREFIX}messages`, formHits: `${PREFIX}form_hits` };

// Table definitions, in MySQL syntax (production). The local dev server translates them for SQLite.
const SCHEMA = [
	`CREATE TABLE IF NOT EXISTS ${TABLE.subscribers} (email VARCHAR(254) PRIMARY KEY, name VARCHAR(100) NOT NULL, source VARCHAR(40) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
	`CREATE TABLE IF NOT EXISTS ${TABLE.messages} (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(254) NOT NULL, message TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
	// One row per saved post. ref is the subscriber email or the message id, so the owner can delete the posts of one ip_hash.
	`CREATE TABLE IF NOT EXISTS ${TABLE.formHits} (id INT AUTO_INCREMENT PRIMARY KEY, form VARCHAR(20) NOT NULL, ip_hash VARCHAR(32) NOT NULL, ref VARCHAR(254) NOT NULL, at BIGINT NOT NULL)`,
];

const HOUR = 3600;
const DAY = 24 * HOUR;
const PER_IP_HOUR = 5;
const KEEP_HITS = 30 * DAY;

// Runs the work. After an error it creates the tables and runs the work one more time, so a normal request runs no DDL.
async function withTables(db, work) {
	try {
		return await work();
	} catch {
		for (const sql of SCHEMA) {
			await db.prepare(sql).run();
		}
		return work();
	}
}

// Saves one post unless the form is over its limits. save() returns the ref of the new row, or null when it saved nothing.
export async function saveForm(db, { form, ipHash, perDay }, save) {
	const now = Math.floor(Date.now() / 1000);
	const count = async (where, ...values) => Number((await db.prepare(`SELECT COUNT(*) AS n FROM ${TABLE.formHits} WHERE form = ? AND ${where}`).bind(form, ...values).first())?.n ?? 0);
	try {
		const full = await withTables(db, async () => (await count('at > ?', now - DAY)) >= perDay || (ipHash !== '' && (await count('ip_hash = ? AND at > ?', ipHash, now - HOUR)) >= PER_IP_HOUR));
		if (full) {
			return fail('busy', 429);
		}
		const ref = await withTables(db, save);
		if (ref !== null) {
			await db.prepare(`INSERT INTO ${TABLE.formHits} (form, ip_hash, ref, at) VALUES (?, ?, ?, ?)`).bind(form, ipHash, String(ref), now).run();
			await db.prepare(`DELETE FROM ${TABLE.formHits} WHERE at < ?`).bind(now - KEEP_HITS).run();
		}
		return ok();
	} catch (err) {
		console.error(err);
		return fail('server', 500);
	}
}
