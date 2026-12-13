# BioMate — agent guide

BioMate is an offline-first Progressive Web App (PWA) for Ghana SHS Biology:
- learning content: 24 curriculum topics, 7 interactive labs, 7 three.js 3D models, a glossary
- AI features: a tutor, topic quizzes with mastery and spaced review, translation into Ghanaian languages, photo identification of specimens
- accounts: optional; administered by the school, with sync and privacy controls

Learning works without an account; AI features and backup need one.

Decision records:
- `docs/adr/0006-progressive-web-app.md` (PWA)
- `0007` (accounts)
- `0008` (PostgreSQL/PGlite)
- `0009` (3D)
- `0010` (roles and granular permissions)
- `0011` (provider keys in the admin dashboard, encrypted)

## Layout

| Path | What |
|---|---|
| `web/` | PWA: React 19, TypeScript (strict, `noUncheckedIndexedAccess`), Vite 6, vite-plugin-pwa (Workbox), react-router 7, idb, three |
| `web/src/data/` | Curriculum, glossary, labs and models catalogues, IndexedDB (`db.ts`, v2), data access and sync export/import (`store.ts`) |
| `web/src/logic/` | Pure logic: mastery, review scheduling, gamification, quiz grading, models (unit-tested) |
| `web/src/api/client.ts` | The only module that calls the backend (`/v1/*`, `/health`) |
| `web/src/auth.tsx` | Session state, cached profile, sync scheduling, sign-out wipe |
| `web/src/three/` | 3D engine, model builders, lazy routes (ADR-0009) |
| `web/src/pages/`, `web/src/components/` | UI. `Account.tsx`: sign-in, register, account, privacy. `pages/admin/*`: admin console (permission-gated tabs: overview, users, roles, integrations, audit, settings) |
| `web/public/sims/` | 5 HTML lab simulations, `bridge.js`, vendored Chart.js |
| `web/e2e/` | Playwright journeys. `fixtures.ts` stubs `/v1/*` and fails on console errors. `accounts.ts` has test-only accounts |
| `backend/` | Node 20+ and Express API (ESM). The only path to OpenAI, Khaya, YouTube and HIBP. Also serves `web/dist` |
| `backend/src/routes/v1/` | `index.js` (mounts, `/system/status`), `accounts.js` (`/auth`, `/me`, `/admin`), `ai.js` (`/tutor`, `/quiz`, `/identify`, `/translate`, `/videos`) |
| `backend/src/http/middleware.js` | Session cookie, CSRF guard, `requireUser`, `requireStaff`, `requirePermission`, `requirePasswordCurrent`, `aiQuota` |
| `backend/src/services/` | Business rules: `auth`, `accounts`, `roles`, `permissions`, `integrations` (dashboard keys, hot reload, test connection), `sync` (pure merge), `passwords`, `maintenance` |
| `backend/src/repositories/` | All SQL: `users`, `sessions`, `roles` (roles, integrations), `misc` (audit, settings, learning, aiUsage) |
| `backend/src/db/` | `pg` or PGlite adapter, migration runner, `migrations/NNN_*.sql` |
| `backend/src/providers/` | Provider adapters (`openai.js`, `khaya.js`, `youtube.js`, `http.js`) |
| `backend/scripts/create-admin.js` | First administrator / admin recovery CLI |
| `legacy/android-prototype/` | Frozen Kotlin/Compose prototype. Reference only; do not build or extend it |
| `docs/` | Docs hub `README.md` by audience; `guides/` (learners, admins), `developers/` (maintainer's guide, API reference), architecture, privacy, ADRs, features, runbooks |

## Commands

These are Bash commands. In PowerShell, set environment variables first, for example `$env:PW_CHANNEL='msedge'`.

```bash
# backend
cd backend && npm ci && npm test            # node:test + supertest on in-memory PGlite
cd backend && npm start                     # API + web/dist; DATABASE_URL or DATA_DIR (default ./data)
cd backend && npm run create-admin -- <username> ["Display Name"]   # prints a one-time password

# web
cd web && npm ci
npm run typecheck && npm run lint && npm test && npm run build
PW_CHANNEL=msedge npx playwright test       # desktop + mobile (Edge locally, Chromium in CI)
PW_ALL_BROWSERS=1 npx playwright test --project=firefox --project=webkit-iphone   # cross-browser
npm run dev                                 # Vite dev server, proxies /v1 and /health to :3000
```

Playwright builds nothing, so run `npm run build` first. Its `webServer` starts `node ../backend/src/server.js` on port 4173 with `WEB_DIST_DIR=dist`, an in-memory database, no provider keys and a bootstrap admin (`e2e/global-setup.ts` sets its password).

## Architecture invariants (do not break)

1. **The browser never calls an AI or data provider.**
   - All OpenAI, Khaya, YouTube and HIBP traffic goes through `backend/`.
   - The server builds every provider request: a fixed model (`OPENAI_MODEL`, default `gpt-6-luna`), fixed `max_completion_tokens`, moderation of tutor input and output.
   - Clients never choose the model, the prompt or the provider URL.
2. **Secrets live only in the server environment.**
   - Never commit `.env*` files; `.env.example` is the exception. `backend/.env` holds the real OpenAI key.
   - Never print, echo, copy or log a key. Never open `backend/.env` or `backend/.env.txt` for reading (denied in `.claude/settings.json`).
   - Check secrets by variable name only.
   - Keys saved in Admin → Integrations are AES-256-GCM encrypted with `SETTINGS_ENCRYPTION_KEY` and never returned by the API or logged.
3. **Layering (backend).**
   - Routes handle HTTP only, services hold the rules, repositories hold all SQL, and providers are the only outbound code.
   - SQL is always parameterised.
   - Migrations are append-only (`002_…sql`); never edit an applied one.
4. **Authentication and authorisation.**
   - Sessions are opaque random tokens in HttpOnly SameSite cookies; only their SHA-256 is stored.
   - Every state-changing `/v1` request passes `csrfGuard`. Admin routes use `requirePermission('<permission>')` (catalogue in `services/permissions.js`). Escalation rules live in `services/roles.js` (`canAssign`, `canManage`) and `services/accounts.js`.
   - AI routes use `requireUser`, `requirePasswordCurrent` and `aiQuota`.
   - Never weaken: the password policy (15+ characters), scrypt parameters, lockout, last-super-admin protection, and the RBAC escalation rules (grant only what you hold; never your own role).
5. **Learner data.**
   - Guests: IndexedDB `biomate` (v2) and `biomate.settings.v1` only.
   - Signed in: the same, plus sync to `learning_state` via `PUT /v1/me/learning-state` (pure merge in `services/sync.js`, validated).
   - Sign-out wipes the device. Never store tokens in browser storage; the cached profile (`biomate.account.v1`) holds no secrets.
   - Never send learner content to providers beyond what a feature needs, and never send names or usernames.
6. **No fake functionality.**
   - No placeholder buttons and no "coming soon".
   - No hardcoded success messages.
   - No canned AI text when a call fails.
7. **Error states are honest.**
   - Unconfigured provider: `503 <feature>_not_configured`. Out of credit: `503 <feature>_out_of_credit`. Not signed in: `401 unauthenticated`.
   - The UI explains each one (`friendlyMessage`, `SignInNotice`).
   - The error contract is always `{error:{code,message}}`.
8. **Content Security Policy.**
   - The app shell uses a strict CSP: `script-src 'self'`, no inline script.
   - Only `/sims/*` may use `'unsafe-inline'`.
   - `upgrade-insecure-requests` is sent only over HTTPS (Safari breaks plain-HTTP LAN servers otherwise).
   - The only cross-origin resource is YouTube thumbnail images.
9. **The lab bridge.**
   - Labs run in a same-origin iframe.
   - `bridge.js` and the host exchange `postMessage`, and both sides validate `origin` and `source`.
10. **Routes and static files must not collide.**
    - SPA routes (`/labs/:id`, `/models/:id`, `/admin/...`) must not share a prefix with static directories (`/sims/`).
11. **Offline first.**
    - The service worker precaches the shell, labs, curriculum and the 3D chunk (`clientsClaim`, `skipWaiting`).
    - Every new static asset must match `workbox.globPatterns`.

## Definition of done

See `docs/DEFINITION_OF_DONE.md`. At a minimum, for every change:
- backend tests, web typecheck, lint, unit tests and build pass
- Playwright passes on desktop and mobile (and on Firefox/WebKit for releases)
- the axe scan shows no serious or critical violations
- the change was checked in a real browser
- docs are updated (`docs/TEST_RESULTS.md`, an ADR if a decision changed)
- results are recorded truthfully: never claim a check you did not run

## Docs

- `docs/ARCHITECTURE.md`
- `docs/PRIVACY.md`
- `docs/MVP_ROADMAP.md`
- `docs/RISK_REGISTER.md`
- `docs/TESTING_STRATEGY.md`
- `docs/WORKING_STATE.md`
- `docs/TEST_RESULTS.md`
- `docs/adr/`: index in `README.md`; add a new ADR rather than editing an accepted one
- `docs/features/`: one spec per feature
- `docs/runbooks/`: deploy, administration, backup-restore, rollback, key rotation

## Git rules

- **Commits:** use Conventional Commits (`feat(web): …`, `fix(backend): …`, `docs: …`, `test: …`, `chore: …`). Keep them atomic: one concern each. End each message with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- **History:** never force-push, never rewrite pushed history, never use `git add -A` blindly. Leave the user's untracked `New folder/` alone.
- **Blocking secret scan before every commit.** `scripts/secret-scan.sh --staged` runs from `.githooks/pre-commit`; enable it once per clone with `git config core.hooksPath .githooks`. CI scans all tracked files. Never bypass with `--no-verify`.
- **Push** only after the relevant checks pass. The remote is `github.com/mhiskall282/biomate-app` (public), so never put internal or employer material in it.

## More detail

- Rules: `.claude/rules/*.md`
- Role agents: `.claude/agents/*.md`
- Task checklists: `.claude/skills/*/SKILL.md`
