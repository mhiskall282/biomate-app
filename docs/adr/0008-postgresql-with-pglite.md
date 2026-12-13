# ADR-0008: PostgreSQL for server data (pg in production, PGlite for development, tests and single-server installs)

Status: Accepted · Date: 2026-12-13

## Context
Accounts (ADR-0007) need a durable server database with transactions. The team's default is PostgreSQL. The development workstation has no PostgreSQL and no Docker. The prebuilt `better-sqlite3` native module crashed with a segmentation fault on Node 22.11; this was observed.

## Options
1. SQLite through a native module. Rejected: the native crash, plus SQL that differs from the production default.
2. PostgreSQL everywhere. Development and CI would need a server, and none is available locally.
3. **PostgreSQL SQL behind one small adapter.** `pg` connects to a real server when `DATABASE_URL` is set. Otherwise **PGlite** runs Postgres compiled to WebAssembly, in-process, persisted to `DATA_DIR`. No native code.

## Decision
Option 3. Repositories use plain parameterised SQL through `db.query(sql, params)` and `db.transaction(fn)`. Migrations are numbered SQL files, applied in order and recorded in a `schema_migrations` table. Tests use in-memory PGlite. CI also runs the API tests against a real PostgreSQL service container.

## Consequences
- One SQL dialect from laptop to production, and moving to managed Postgres means setting `DATABASE_URL`.
- PGlite allows a single connection, so a PGlite install must be a single server process. For more than one instance, use `DATABASE_URL`.
- Backups: `pg_dump` for Postgres; for PGlite, stop the process and copy `DATA_DIR` (see `docs/runbooks/backup-restore.md`).
