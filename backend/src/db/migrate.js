// Applies numbered SQL migrations (src/db/migrations/NNN_name.sql) once each, in order,
// recording them in schema_migrations. Never edit an applied migration: add a new file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

export function listMigrations(dir = MIGRATIONS_DIR) {
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d{3}_[a-z0-9_]+\.sql$/.test(f))
    .sort()
    .map((file) => ({ id: file.slice(0, 3), file, sql: fs.readFileSync(path.join(dir, file), 'utf8') }));
}

export async function runMigrations(db, migrations = listMigrations()) {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id text PRIMARY KEY,
    file text NOT NULL,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const done = new Set((await db.query('SELECT id FROM schema_migrations')).rows.map((r) => r.id));
  const applied = [];
  for (const m of migrations) {
    if (done.has(m.id)) continue;
    await db.transaction(async (tx) => {
      // Split on statement boundaries; migrations contain no functions with embedded semicolons.
      for (const statement of m.sql.split(/;\s*(?:\r?\n|$)/).map((s) => s.trim()).filter(Boolean)) {
        await tx.query(statement);
      }
      await tx.query('INSERT INTO schema_migrations (id, file) VALUES ($1, $2)', [m.id, m.file]);
    });
    applied.push(m.file);
  }
  return applied;
}
