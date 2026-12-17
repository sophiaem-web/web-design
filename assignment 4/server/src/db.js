/**
 * SQLite connection and schema initialisation.
 *
 * The project uses `node:sqlite`, the synchronous SQLite driver built into
 * Node.js 22.13+. There is no native add-on to compile, so `npm install`
 * works without a C++ toolchain. The database file is created automatically
 * the first time the server starts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DEFAULT_DB_FILE =
  process.env.DAYMARK_DB || path.join(__dirname, '..', 'data', 'daymark.db');

/**
 * Open (or create) a SQLite database and make sure the schema exists.
 * Pass ':memory:' for an isolated throw-away database, as the tests do.
 */
export function openDatabase(file = DEFAULT_DB_FILE) {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }

  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);

  return db;
}
