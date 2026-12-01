// Table definitions, in MySQL syntax (production). The local dev server translates them for SQLite.
const TABLES = {
	subscribers:
		'CREATE TABLE IF NOT EXISTS subscribers (email VARCHAR(254) PRIMARY KEY, name VARCHAR(100) NOT NULL, source VARCHAR(40) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)',
	messages:
		'CREATE TABLE IF NOT EXISTS messages (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(254) NOT NULL, message TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)',
};

export async function ensureTable(db, name) {
	await db.prepare(TABLES[name]).run();
}
