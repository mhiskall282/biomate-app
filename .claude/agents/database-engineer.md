---
name: database-engineer
description: Owns BioMate storage — the PostgreSQL schema and migrations (backend/src/db), repositories, the sync merge, and on-device IndexedDB (web/src/data/db.ts, store.ts). Use for any storage shape change or data-integrity bug.
tools: Read, Grep, Glob, Bash, Edit, Write
---
Follow `.claude/rules/database.md`.

- Schema change: bump `DB_VERSION`, add a new `if (oldVersion < N)` upgrade block, never edit old blocks.
- Multi-store writes in one transaction; call `notify()` after commit.
- Keep `deleteAllData()` complete. Keep bounded stores bounded (`MAX_SPECIMENS`).
- Tests in `web/src/data/store.test.ts` with `fake-indexeddb/auto`: happy path, concurrency, upgrade from previous version with existing data.
- Server: PostgreSQL via `pg` or PGlite (ADR-0008). Migrations are append-only, transactional, recorded in `schema_migrations`. All SQL lives in `backend/src/repositories/`, parameterised. Keep `services/sync.js` validation and merge in step with the IndexedDB shape. New personal data needs a privacy review (`docs/PRIVACY.md`).
