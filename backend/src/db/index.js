// One small database interface over two PostgreSQL drivers (ADR-0008):
//   - pg (node-postgres) when DATABASE_URL is set: production / managed Postgres.
//   - PGlite (Postgres compiled to WASM, in-process) otherwise: development, tests, single server.
// Repositories only ever use query(sql, params) and transaction(fn).
import fs from 'node:fs';
import { runMigrations } from './migrate.js';

/**
 * @typedef {{ rows: any[], rowCount?: number }} QueryResult
 * @typedef {{ query: (sql: string, params?: unknown[]) => Promise<QueryResult> }} Queryable
 * @typedef {Queryable & { kind: 'pg'|'pglite', transaction: <T>(fn: (tx: Queryable) => Promise<T>) => Promise<T>, close: () => Promise<void> }} Database
 */

async function createPg(databaseUrl) {
  const { default: pg } = await import('pg');
  // Return BIGINT/COUNT as numbers (values here are small counters).
  pg.types.setTypeParser(20, (v) => Number.parseInt(v, 10));
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });
  return {
    kind: 'pg',
    query: (sql, params) => pool.query(sql, params),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn({ query: (sql, params) => client.query(sql, params) });
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function createPglite(dataDir) {
  const { PGlite, types } = await import('@electric-sql/pglite');
  if (dataDir) fs.mkdirSync(dataDir, { recursive: true });
  const db = await PGlite.create(dataDir || undefined, {
    parsers: { [types.INT8]: (v) => Number.parseInt(v, 10) },
  });
  // PGlite has a single connection; serialise top-level work so a transaction never interleaves
  // with another request's statements.
  let queue = Promise.resolve();
  const exclusive = (fn) => {
    const run = queue.then(fn, fn);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
  return {
    kind: 'pglite',
    query: (sql, params) => exclusive(() => db.query(sql, params)),
    transaction: (fn) => exclusive(() => db.transaction((tx) => fn({ query: (sql, params) => tx.query(sql, params) }))),
    close: () => db.close(),
  };
}

/** Opens the database and applies pending migrations. `dataDir: ''` means in-memory (tests). */
export async function openDatabase({ databaseUrl, dataDir } = {}) {
  const db = databaseUrl ? await createPg(databaseUrl) : await createPglite(dataDir);
  await runMigrations(db);
  return db;
}
