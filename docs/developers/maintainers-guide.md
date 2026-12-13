# Maintainer's guide

**For:** open-source contributors and maintainers. Read [ARCHITECTURE.md](../ARCHITECTURE.md) first, then [CONTRIBUTING.md](../../CONTRIBUTING.md). The agent rules in [`.claude/rules/`](../../.claude/rules/) are the same rules written for AI assistants; they're short and worth reading.

## Codebase tour

```
backend/src/
  server.js              process entry: config, DB, encryption key, context.init(), listen, shutdown
  app.js                 createContext() (repos + services) and createApp() (HTTP pipeline)
  config.js              every environment variable, read once
  db/                    pg or PGlite adapter, migration runner, migrations/NNN_*.sql
  repositories/          ALL SQL (users, sessions, roles+integrations, misc: audit/settings/learning/aiUsage)
  services/              business rules: auth, accounts, roles, permissions, integrations, sync, passwords, maintenance
  security/secretBox.js  AES-256-GCM for stored API keys
  providers/             outbound calls only: openai, khaya, youtube, http (timeouts/retries), verify ("Test connection")
  http/middleware.js     session cookie, CSRF guard, requireUser/Staff/Permission, aiQuota
  routes/v1/             HTTP adapters: index (mounts, /system/status), accounts (/auth, /me, /admin), ai
backend/test/            node:test + supertest; helpers.js builds an app over in-memory PGlite
web/src/
  api/client.ts          the only module that talks to the backend; types for every response
  auth.tsx               session state, sync scheduling, sign-out wipe
  pages/admin/           admin console: common (AdminPage gate, nav), Users, Roles, Integrations, AuditSettings
  pages/, components/    learner UI
  data/                  curriculum, IndexedDB (db.ts), store.ts (all IndexedDB access)
  logic/                 pure functions (unit-tested)
  three/                 three.js engine and models (lazy-loaded)
web/e2e/                 Playwright journeys + axe
```

**The dependency rule:** routes → services → repositories → db. Routes never contain SQL or business rules; repositories never decide who may do something.

## Local setup

```bash
cd backend && npm ci && npm test        # 85 tests, in-memory PostgreSQL (PGlite); no Docker needed
cd web && npm ci && npm run typecheck && npm run lint && npm test && npm run build
cd web && npx playwright install && npx playwright test   # starts the backend itself on :4173
git config core.hooksPath .githooks     # blocking secret scan before each commit
```

To run the tests against a real PostgreSQL: `TEST_DATABASE_URL=postgres://user:pass@localhost:5432/biomate_test npm test`. Use a throwaway database: tests truncate tables.

## Common changes, step by step

### Add a permission

1. Add it to `PERMISSION_GROUPS` in `backend/src/services/permissions.js` (id `area.verb`, plain-English label). Super administrators get it automatically; other roles must be ticked.
2. If it implies another permission, add it to `IMPLIES`.
3. Guard the route: `can('area.verb')` in `routes/v1/accounts.js`. If the rule depends on the target (for example "not your own"), check it in the service as well.
4. Frontend: add it to the `Permission` union in `web/src/api/client.ts`. If it unlocks a new area, add an entry to `ADMIN_AREAS` in `pages/admin/common.tsx` and wrap the page in `<AdminPage permission=…>`.
5. Tests: a backend test for allowed and refused (403), and an e2e check if the UI changes.
6. Document it in [docs/guides/admin/roles-and-permissions.md](../guides/admin/roles-and-permissions.md) and [api-reference.md](api-reference.md).

### Add an integration (a new outside service)

1. Provider module in `backend/src/providers/<name>.js` using `fetchJson` (timeouts, one retry, out-of-credit mapping). Expose `configured`.
2. A `verify<Name>()` in `providers/verify.js` that makes the cheapest real call and maps statuses to `RESULT.*`.
3. Register it in `services/integrations.js`: `PROVIDERS`, `PROVIDER_INFO` (label, what it powers, env var, where to get a key), `build()`, `verify()`, and `envKeys`.
4. New migration altering the `integrations.provider` CHECK constraint (never edit `002`).
5. Routes use `providers.<name>`; when unconfigured, throw `notConfigured('<feature>')` → 503 that the UI explains.
6. Add a section to [docs/guides/admin/integrations.md](../guides/admin/integrations.md) and update [PRIVACY.md](../PRIVACY.md) (it's a new data processor).

### Change the database

1. Add `backend/src/db/migrations/00N_short_name.sql`. Migrations run at start-up, in order, each in a transaction. **Never edit an applied migration.**
2. Put the SQL that uses it in a repository, with `$1` parameters only.
3. Inside `db.transaction(async (tx) => …)`, pass `tx` to **every** query. PGlite has a single connection, so a query outside the transaction waits forever (this hang has happened before).
4. If it holds personal data, include it in `exportData`, make sure account deletion removes it, and update PRIVACY.md.
5. Update `TRUNCATE` in `backend/test/helpers.js` if you add a table.

### Add an admin page

1. Create it under `web/src/pages/admin/`, wrapped in `<AdminPage title=… permission=…>`.
2. Add a route in `App.tsx` and, for a tab, an `ADMIN_AREAS` entry.
3. Add it to `ADMIN_PAGES` in `e2e/a11y.spec.ts`.
4. Hide buttons the user can't use (`can(user, …)`), but remember the server is the real guard.

### Add an API endpoint

1. Additive changes go in `/v1` (bump `API_VERSION` minor in `routes/v1/index.js`). Breaking changes need a `/v2` router mounted alongside.
2. Validate every input (`validate.js` helpers or the service), and return errors as `ApiError` → `{ error: { code, message } }`.
3. Client method and types in `web/src/api/client.ts`; friendly text for any new error code in `FRIENDLY`.
4. Document it in [api-reference.md](api-reference.md).

## Security checklist for reviews

- [ ] Every new admin route has a permission guard; target-dependent rules are in the service (`canManage`, `canAssign`)
- [ ] No permission can be granted by someone who lacks it; no self-escalation path
- [ ] Inputs validated and size-limited; SQL parameterised
- [ ] No secrets, tokens, passwords, prompts or images in logs, responses or the audit log
- [ ] New personal data covered by export, deletion and PRIVACY.md
- [ ] Errors honest (`*_not_configured`, `*_out_of_credit`), never fake success
- [ ] `npm audit --omit=dev` clean in both packages

## Releasing

1. All CI jobs green (secret scan, backend on PGlite and PostgreSQL, web, Playwright).
2. Run `PW_ALL_BROWSERS=1 npx playwright test --project=firefox --project=webkit-iphone` locally.
3. Record results in `docs/TEST_RESULTS.md` (observed facts only) and update `WORKING_STATE.md`.
4. Tag the release (`git tag v1.x.y && git push origin v1.x.y`). Operators deploy it with [runbooks/deploy.md](../runbooks/deploy.md); migrations run on start.
