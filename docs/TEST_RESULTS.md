# Test Results

## 2026-12-13 — Baseline (commit `a7c4451`, prototype as found)
Machine: Windows 10, JDK 21.0.13, Node 22.11, no Android SDK.

| Suite | Command | Result | Notes |
|---|---|---|---|
| Gradle configure | `./gradlew help` | ✅ BUILD SUCCESSFUL | Gradle 9.1.0 + AGP 8.5.0; Gradle-10 deprecation warnings |
| Android compile | `./gradlew :app:compileDebugKotlin` | ❌ FAILED | "SDK location not found" — no Android SDK on machine |
| Android unit tests | — | ⛔ not run | Blocked by SDK; only template test exists |
| Android lint | — | ⛔ not run | Blocked by SDK |
| Instrumented/UI tests | — | ⛔ not run | No device/emulator; VT-x disabled |
| Backend install/audit | `npm install && npm audit` | ✅ 71 packages, 0 vulnerabilities | No lockfile in repo |
| Backend startup w/o key | `node server.js` | ✅ fails fast as coded | "Missing OPENAI_API_KEY" |
| Backend `/health` | `curl` | ✅ `{"status":"ok","service":"biomate-api"}` | |
| Backend auth | `curl` without token | ✅ 401 | |
| Backend default token | `curl` with `dev-biomate-token` | ❌ accepted and forwarded to OpenAI | Security defect E-06 |
| Backend CORS | `curl` with foreign Origin | ❌ `Access-Control-Allow-Origin: *` | E-06 |
| HTML labs (Playwright, Edge 159) | 5 labs × desktop/mobile × online/offline = 20 runs | ⚠️ 14 clean, 6 with errors | See below |

HTML lab details:
- Genetics, Mitosis, Meiosis: 0 errors in all 12 runs; no horizontal overflow; bridge calls observed.
- Photosynthesis: `pageerror: compareExperiment is not defined` in all 4 runs (button "Compare 20% vs 80%").
- Transport: offline → CDN Chart.js blocked → `Chart is not defined`; graph blank, sim counters stay 0 (2 runs). Online desktop: one 404 console error (likely missing favicon; unverified).

Known limitations: Android app behaviour is entirely unverified on this machine.

## 2026-12-13 — PWA MVP (commits `d202e07`…`c9e3271`)
Machine: Windows 10, Node 22.11.0, Microsoft Edge 159 (Playwright 1.66 `channel: msedge`). All results below were observed in this session.

| Suite | Command | Result |
|---|---|---|
| Backend unit/API | `cd backend && npm test` | ✅ 34/34 pass (after review fixes) |
| Backend prod deps | `npm audit` | ✅ 0 vulnerabilities |
| Backend smoke (no keys) | `node src/server.js` + curl | ✅ `/health` → `features` all false; `/v1/tutor` → 503 `ai_not_configured` |
| Web typecheck | `npm run typecheck` (app + node tsconfigs) | ✅ 0 errors |
| Web lint | `npm run lint` | ✅ 0 problems (after fixing 4 react-hooks findings) |
| Web unit | `npm test` (vitest) | ✅ 21/21 (logic 16, store 5 incl. concurrency) |
| Web build | `npm run build` | ✅ JS 330 kB (104 kB gzip); SW precache 21 entries / 685 KiB |
| Web prod deps | `npm audit --omit=dev` | ✅ 0 vulnerabilities |
| Web all deps | `npm audit` | ⚠️ 4 moderate, dev/build-time only (glob/minimatch via workbox-build, eslint). Not shipped to users |
| E2E journeys | `PW_CHANNEL=msedge npx playwright test` | ✅ **50/50** (25 tests × desktop + Pixel 7 projects) |
| Secret scan | `bash scripts/secret-scan.sh` | ✅ clean; proven to block a planted fake key and a staged `.env.txt` |

E2E coverage (every test also fails on any console error, page error, cross-origin request):
welcome persistence · bottom nav + no horizontal overflow on 13 pages · not-found routes · security headers ·
topic → quiz → 100 % → Secure, XP, badge, review persisted · wrong answers → Low + recommendation ·
quiz 503 message + retry · topic AI context sent · 5 HTML labs: every button + slider, no script errors ·
photosynthesis compare, save trial, AI explain with learner question, trials explain/delete ·
transport chart uses vendored Chart.js · enzyme denaturation/limiting factor/save · food web hawk effect ·
tutor 503 → retry → answer, offline disables send · translate request body · identify downscale to JPEG + history ·
glossary search · settings persist + delete-all-data · **service worker: offline reload, topic, lab and glossary work**.

Bugs found and fixed by this verification:
1. Backend returned 500 for every SPA route — `res.sendFile` needs an absolute `WEB_DIST_DIR` (regression test added).
2. Lab inline `onclick` handlers blocked by CSP `script-src-attr 'none'` (regression test added).
3. Offline, `/labs/mitosis` served the raw lab HTML instead of the app (route/static path collision with Workbox clean URLs) — sims moved to `/sims/`.
4. First visit not controlled by the service worker (no `clientsClaim`) — offline would fail until a reload.
5. Secret-scan forbidden-file check silently passed because `grep -P` is unsupported in this locale — switched to ERE.

Not verified (limitations):
- Real OpenAI / Khaya / YouTube responses — no valid keys used (leaked key must not be used). AI flows are verified against stubs and the 503 path only.
- Khaya endpoint and language codes (R-11).
- A physical Android phone, iOS Safari, Firefox; screen readers (structure checked, not audited with NVDA/TalkBack).
- ~~CI on GitHub~~ — now verified: run [49138179049](https://github.com/mhiskall282/biomate-app/actions/runs/49138179049) on `b36b059` passed all jobs (secret-scan, backend, web incl. Playwright chromium).

### Independent code review (2026-12-13)
A separate read-only reviewer found no high-severity issues (postMessage validation, XSS and CSP held up). Every medium and low finding was confirmed against the code and fixed, with tests:

| Finding | Fix | Test |
|---|---|---|
| Higher quiz scores were reviewed sooner than lower ones | ≥90 → `current*2+3` days (always ≥ the 70–89 band) | ordering test in `logic.test.ts` |
| "Delete all my data" could report success while blocked by another tab | `blocking()` closes connections; blocked → clear error; reset only after success | `store.test.ts`, `tools.spec` |
| Server could outlast the 45 s client timeout; immediate 429 retry; body-read error → 500 | per-call timeouts (moderation 6 s, chat 22 s), retry only quick failures with `Retry-After` backoff, body read wrapped | `api.test.js` |
| `/v1/videos` unlimited and uncached (YouTube quota) | per-IP limit (60/15 min) + 6 h in-memory cache of 300 queries | `api.test.js` |
| `</learner_data>` could break out of the prompt delimiter; only `question` moderated; no output moderation | `<`/`>` neutralised in learner fields; all free text moderated (tutor and quiz); tutor answers moderated, failing closed | `api.test.js` |
| Daily cap counted 400 and 503 responses | refunded on 4xx (except 429) and 503 | `api.test.js` |
| `TRUST_PROXY` spoofing if port exposed | deploy runbook: proxy-only port | — (documentation) |
| Photo privacy notice overstated | notice now says OpenAI may retain API data for abuse monitoring | — |
| Streak not recorded for a PWA left open overnight | also recorded on `visibilitychange` | — (manual reasoning) |

After the fixes: backend 34/34, web unit 21/21, lint 0, typecheck 0, Playwright 50/50 (Edge, desktop + mobile).

## 2026-12-13: v1.1 accounts, administration, privacy, PostgreSQL, 3D

Machine: Windows 10, Node 22.11, Edge (Chromium), Playwright 1.66 with bundled Firefox and WebKit. All results below were observed.

| Suite | Command | Result |
|---|---|---|
| Backend API + units (PGlite in memory) | `cd backend && npm test` | ✅ 67/67 |
| Backend on real PostgreSQL 17 | CI job `backend-postgres` (run 49152801820) | ✅ 67/67 |
| Backend dependencies | `npm audit --omit=dev` | ✅ 0 vulnerabilities |
| Web typecheck / lint | `npm run typecheck`, `npm run lint` | ✅ clean |
| Web unit (incl. IndexedDB v1→v2 upgrade, sync export/import) | `npm test` | ✅ 43/43 |
| Web build | `npm run build` | ✅ precache 26 entries (~1.32 MB); expected chunk-size warning for three.js |
| Web dependencies | `npm audit --omit=dev` | ✅ 0 vulnerabilities |
| Playwright Edge desktop + mobile | `PW_CHANNEL=msedge npx playwright test` | ✅ 88/88 |
| Playwright Firefox + WebKit (iPhone 14 profile) | `PW_ALL_BROWSERS=1 npx playwright test --project=firefox --project=webkit-iphone` | ✅ 88/88 (6.6 min) |
| Accessibility (axe, 18 guest/account/admin pages) | `e2e/a11y.spec.ts` | ✅ no serious or critical violations in all four browser projects |
| CI | GitHub Actions run 49152801820 | ✅ secret-scan, backend, backend-postgres, web |

Defects found and fixed during this round: an endless session-check loop (unstable settings callbacks), 401 console noise for guests, contrast failures (class clash, faded locked badges), admin data fetched for guests, a server/client sync limit mismatch, and **WebKit unable to load anything over plain HTTP** because of `upgrade-insecure-requests` (now sent only over HTTPS; regression test).

### Live checks (built-in browser, server with the real `.env`, in-memory database)

| Check | Result |
|---|---|
| `/health` with the OpenAI key | ✅ `ai: true` |
| Bootstrap admin, forced password change | ✅ |
| Breached-password check (live HIBP range API) | ✅ rejected a known breached password |
| Tutor → OpenAI | ⚠️ the request reached OpenAI: 429 `credit_balance_exhausted`. The UI showed the honest "run out of credit" message and the quota was refunded (AI requests today = 0). Answers not verified |
| 3D animal cell | ✅ rendered |
| Service worker in the built-in pane | ❌ pane refuses registration (`sw.js` served 200); offline e2e passes in Edge, Firefox and WebKit |

### Not verified

Live AI answers (no OpenAI credit), Khaya and YouTube (no keys), real phones, screen readers (TalkBack, VoiceOver).

## 2026-12-13: v1.2 roles and permissions, integrations (Windows 10, Node 22, Edge)

| Suite | Command | Result |
|---|---|---|
| Backend API + units | `cd backend && npm test` | ✅ 85/85, including 18 RBAC and integrations tests (`test/rbac.test.js`) |
| Web typecheck / lint | `npm run typecheck && npm run lint` | ✅ clean |
| Web unit | `npm test` | ✅ 43/43 |
| Web build | `npm run build` | ✅ 26 precache entries |
| Playwright, Edge desktop + mobile, full suite | `PW_CHANNEL=msedge npx playwright test` | ⚠️ 91/92. The one failure was a test-isolation bug: the desktop and mobile projects changed the same server-wide YouTube integration at the same time. Fixed by giving each project its own provider |
| Playwright after the fix | `PW_CHANNEL=msedge npx playwright test e2e/roles.spec.ts e2e/accounts.spec.ts` | ✅ 14/14 |
| axe (in the full run) | `a11y.spec.ts`, now including `/admin/roles`, `/admin/roles/new`, `/admin/roles/account_manager`, `/admin/integrations` | ✅ no serious or critical violations |

Earlier runs on the same day failed on 30-second test timeouts while scrypt hashing and 3D pages ran in parallel. The per-test budget is now 60 s (`playwright.config.ts`); no assertion was weakened. One admin-journey assertion waits 15 s for user creation, as the testing rules require.

Not verified:
- real OpenAI, Khaya or YouTube keys entered through the dashboard (the owner will do this; Test connection is covered with stubbed provider responses)
- Firefox and WebKit for v1.2
- the Khaya sign-up pages beyond `khaya.ai/pricing`
