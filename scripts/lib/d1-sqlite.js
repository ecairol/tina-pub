import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// A local stand-in for env.DB. Production speaks the D1 API to MySQL; this speaks it to SQLite.
// Keep app SQL in the subset both engines share. Only table definitions get translated here.
const toSqlite = (sql) => sql.replace(/\bINT\s+AUTO_INCREMENT\s+PRIMARY\s+KEY\b/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');

export function createD1(file) {
	if (file !== ':memory:') {
		mkdirSync(dirname(file), { recursive: true });
	}
	const db = new DatabaseSync(file);
	const statement = (sql, params = []) => ({
		bind: (...values) => statement(sql, values),
		async run() {
			const r = db.prepare(sql).run(...params);
			return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
		},
		async all() {
			return { success: true, results: db.prepare(sql).all(...params), meta: {} };
		},
		async first(column) {
			const row = db.prepare(sql).get(...params) ?? null;
			return column ? (row?.[column] ?? null) : row;
		},
		async raw() {
			return db.prepare(sql).all(...params).map((row) => Object.values(row));
		},
	});
	return {
		prepare: (sql) => statement(toSqlite(sql)),
		batch: (statements) => Promise.all(statements.map((s) => s.run())),
		async exec(sql) {
			db.exec(toSqlite(sql));
			return { count: 1 };
		},
		close: () => db.close(),
	};
}
