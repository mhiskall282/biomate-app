# Data and storage rules

## Server: PostgreSQL (ADR-0008)

- `pg` when `DATABASE_URL` is set; otherwise PGlite in `DATA_DIR` (`''` = in memory, used by tests). Same SQL for both.
- Schema changes: add `backend/src/db/migrations/NNN_description.sql` (next number). Never edit an applied migration. Each runs in a transaction and is recorded in `schema_migrations`. Statements are split on `;` at line end.
- All SQL in `backend/src/repositories/`, always with `$1` parameters. Escape `%`/`_` in `ILIKE` searches (see `users.list`).
- Multi-step changes use `db.transaction(async (tx) => …)` and pass `tx` to repository calls (e.g. account deletion, bulk creation, sync's `SELECT … FOR UPDATE`).
- Deleting a user must remove all their rows (FK `ON DELETE CASCADE`) and anonymise their audit entries. Keep `exportData` complete when adding personal data, and update `docs/PRIVACY.md`.
- Never store plaintext passwords, session tokens, provider API keys (use `secretBox`) or provider prompts/answers.
- `roles` (permissions as jsonb; `admin`/`learner` are `system`) and `integrations` (encrypted keys) come from migration 002. Starter roles are seeded by `rolesService.seedDefaults`, not SQL. The test reset truncates tables and deletes non-system roles.

## Device: IndexedDB (`web/src/data/db.ts`)

- Database `biomate`, version **2**. Stores: `progress` (keyPath `topicId`), `reviews` (keyPath `topicId`, index `byNextReview`, `updatedAt`), `trials` (auto `id`, `uid`, index `byCreatedAt`), `specimens` (auto `id`, `uid`, index `byCreatedAt`, max 50), `game` (single record `'state'`), `meta` (`'tombstones'`).
- Schema changes: bump the version and add a new `if (oldVersion < N)` block in `upgrade`. Never edit an existing block or drop data. Add a fake-indexeddb test that opens the old version, writes data, then upgrades (see `sync.test.ts`).
- Access only through `web/src/data/store.ts`. Multi-store updates use one transaction. After a successful write call `notify()` (this also schedules sync).
- Deleting a trial or specimen records its `uid` in tombstones so sync removes it everywhere.
- `exportLearningState` / `importLearningState` must cover every synced store, and must stay in step with `backend/src/services/sync.js` (field names and size limits).
- `deleteAllData()` must clear every store; sign-out calls it.

## Never

- Never store secrets or tokens in browser storage.
- Never send learner data to the backend except through sync or the fields a feature needs (e.g. trial setup for "Explain with AI"). Never send names or usernames to AI providers.
