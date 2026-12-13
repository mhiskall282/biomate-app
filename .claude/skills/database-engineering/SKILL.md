---
name: database-engineering
description: Use when changing BioMate storage — PostgreSQL migrations and repositories, the sync merge, or on-device IndexedDB stores, upgrades, store.ts functions, data deletion or settings shape.
---
# Database engineering (IndexedDB)

1. Read `web/src/data/db.ts` and `web/src/data/store.ts`; follow `.claude/rules/database.md`.
2. Schema change: increment the DB version; add `if (oldVersion < N) { … }` in `upgrade`; never modify earlier blocks.
3. Write functions: validate input; one transaction across all touched stores; `await tx.done`; then `notify()`.
4. Update `deleteAllData()` for new stores; keep bounded stores bounded.
5. Tests in `web/src/data/store.test.ts` (`fake-indexeddb/auto`, `closeDb()` between tests): CRUD, concurrency, upgrade-with-existing-data, delete-all.
6. `cd web && npm test && npm run typecheck`.
7. Settings shape change → version the `biomate.settings.v1` key and migrate in `web/src/settings.tsx`.
