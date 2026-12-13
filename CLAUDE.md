# BioMate — agent guide

BioMate is an offline-first Progressive Web App (PWA) for Ghana SHS Biology: 24 curriculum topics, 7 interactive labs, a glossary, an AI tutor, topic quizzes with mastery and spaced review, saved lab trials, translation into Ghanaian languages, and photo identification of specimens. Learners don't need an account, and their data stays on their device. Decision record: `docs/adr/0006-progressive-web-app.md`.

## Layout

| Path | What |
|---|---|
| `web/` | PWA: React 19, TypeScript (strict, `noUncheckedIndexedAccess`), Vite 6, vite-plugin-pwa (Workbox), react-router 7, idb |
| `web/src/data/` | Curriculum, glossary, labs catalogue, IndexedDB (`db.ts`), data access (`store.ts`) |
| `web/src/logic/` | Pure logic: mastery and review scheduling, gamification, quiz grading, enzyme and food-web models (unit-tested) |
| `web/src/api/client.ts` | The only module that calls the backend (`/v1/*`, `/health`) |
| `web/src/pages/`, `web/src/components/` | UI |
| `web/public/sims/` | 5 HTML lab simulations, `bridge.js`, vendored Chart.js |
| `web/e2e/` | Playwright journeys (`fixtures.ts` stubs `/v1/*` and fails on console errors) |
| `backend/` | Node 20+ and Express API (ESM). The only path to OpenAI, Khaya and YouTube. Also serves `web/dist` |
| `backend/src/providers/` | Provider adapters (`openai.js`, `khaya.js`, `youtube.js`, `http.js`) |
| `backend/src/routes/v1.js` | `/v1/tutor`, `/v1/quiz`, `/v1/identify`, `/v1/translate`, `/v1/videos` |
| `legacy/android-prototype/` | Frozen Kotlin/Compose prototype. Reference only; do not build or extend it |
| `docs/` | Audits, architecture, roadmap, testing strategy, ADRs (`docs/adr/`), features, runbooks |

## Commands

These are Bash commands. In PowerShell, set the environment variable first with `$env:PW_CHANNEL='msedge'`.

```bash
# backend
cd backend && npm ci && npm test            # node:test + supertest
cd backend && npm start                     # serves API (+ web/dist if WEB_DIST_DIR set)

# web
cd web && npm ci
npm run typecheck                           # app + node tsconfigs
npm run lint                                # eslint, react-hooks rules
npm test                                    # vitest (node env, fake-indexeddb)
npm run build                               # typecheck + vite build + service worker
PW_CHANNEL=msedge npx playwright test       # local (installed Edge); CI uses Playwright chromium
npm run dev                                 # Vite dev server, proxies /v1 and /health to :3000
```

Playwright builds nothing, so run `npm run build` first. Its `webServer` starts `node ../backend/src/server.js` on port 4173 with `WEB_DIST_DIR=dist` and no provider keys.

## Architecture invariants (do not break)

1. **The browser never calls an AI or data provider.** All OpenAI, Khaya and YouTube traffic goes through `backend/`. The server builds every provider request: a fixed model (`OPENAI_MODEL`, default `gpt-4o-mini`), fixed token caps and moderation on tutor input. Clients never choose the model, the prompt or the provider URL.
2. **Secrets live only in the server environment.**
   - Never commit `.env*` files; `.env.example` is the exception.
   - `backend/.env.txt` contains a leaked real OpenAI key. **Never open, print, copy or commit it.** It is gitignored by `*.env.txt`.
   - Check secrets by variable name only, never by value.
3. **Learner data stays on the device.**
   - Progress, reviews, trials, specimens and game state live in IndexedDB, in the `biomate` database.
   - Settings live in localStorage under `biomate.settings.v1`.
   - There is no server database and there are no accounts.
4. **No fake functionality.**
   - No placeholder buttons and no "coming soon".
   - No hardcoded success messages.
   - No canned AI text when a call fails.
5. **Error states are honest.**
   - An unconfigured provider returns `503 {error:{code:"<feature>_not_configured"}}`, and the UI says so plainly (`friendlyMessage`).
   - When the device is offline, features that need the network are disabled with a reason.
   - The error contract is always `{error:{code,message}}`.
6. **Content Security Policy.**
   - The app shell uses a strict CSP: `script-src 'self'`, no inline script.
   - Only `/sims/*` may use `'unsafe-inline'` (and `script-src-attr 'unsafe-inline'`).
   - The only cross-origin resource allowed is YouTube thumbnail images (`img-src https://i.ytimg.com`); scripts, styles and fonts are same-origin, and Chart.js is vendored.
7. **The lab bridge.**
   - Labs run in a same-origin iframe.
   - `bridge.js` maps `BioMateInterface`/`Android` calls to `postMessage({source:'biomate-lab', method, args})`.
   - The host replies with `{source:'biomate-host', type}`.
   - Both sides validate `origin` and `source`.
8. **Routes and static files must not collide.** SPA routes such as `/labs/:id` must not share a path prefix with static directories (`/sims/`). Workbox maps clean URLs, so a collision breaks offline use.
9. **Offline first.** The service worker precaches the app shell, all labs and the curriculum, and uses `clientsClaim` and `skipWaiting`. Every new static asset must be matched by `workbox.globPatterns`.

## Definition of done

See `docs/DEFINITION_OF_DONE.md`. At a minimum, for every change:
- typecheck, lint, unit tests and build pass
- Playwright passes on the desktop and mobile projects
- the change was checked in a real browser
- docs are updated (`docs/TEST_RESULTS.md`, an ADR if a decision changed)
- results are recorded truthfully: never claim a check you did not run

## Docs

- `docs/ARCHITECTURE.md`
- `docs/MVP_ROADMAP.md` (decisions D1–D8)
- `docs/RISK_REGISTER.md`
- `docs/TESTING_STRATEGY.md`
- `docs/WORKING_STATE.md`
- `docs/adr/`: index in `README.md`; add a new ADR rather than editing an accepted one
- `docs/features/`: one spec per feature
- `docs/runbooks/`: deploy, rollback, key rotation

## Git rules

- **Commits:** use Conventional Commits (`feat(web): …`, `fix(backend): …`, `docs: …`, `test: …`, `chore: …`). Keep them atomic: one concern each. End each message with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- **History:** never force-push, never rewrite pushed history, never use `git add -A` blindly. Leave the user's untracked `New folder/` alone.
- **Blocking secret scan before every commit.** `scripts/secret-scan.sh --staged` runs from `.githooks/pre-commit`; enable it once per clone with `git config core.hooksPath .githooks`. CI runs `scripts/secret-scan.sh` over all tracked files. A hit aborts the commit: fix the cause, never bypass with `--no-verify`.
- **Push** only after the relevant checks pass. The remote is `github.com/mhiskall282/biomate-app` (public), so never put internal or employer material in it.

## More detail

- Rules: `.claude/rules/*.md`
- Role agents: `.claude/agents/*.md`
- Task checklists: `.claude/skills/*/SKILL.md`
