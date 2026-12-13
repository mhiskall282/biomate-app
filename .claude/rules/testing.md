# Testing rules

| Layer | Tool | Location | Command |
|---|---|---|---|
| Backend API + units | node:test + supertest, in-memory PGlite (`TEST_DATABASE_URL` → real Postgres) | `backend/test/*.test.js` (`helpers.js`) | `cd backend && npm test` |
| Web logic + store | vitest (node env) + fake-indexeddb | `web/src/**/*.test.ts` | `cd web && npm test` |
| Journeys + a11y | Playwright (desktop + mobile; Firefox/WebKit with `PW_ALL_BROWSERS=1`), axe | `web/e2e/*.spec.ts` | `cd web && npm run build && PW_CHANNEL=msedge npx playwright test` |

- Every bug fix gets a regression test at the lowest layer that reproduces it.
- Backend tests stub providers via `createApp({ providers })` — never call real OpenAI/Khaya/YouTube in tests; no keys in CI.
- E2E: import `test`/`expect` from `./fixtures`. Its auto fixtures fail the test on any console error, page error or request to another origin. Use `allowConsole(/pattern/)` only for an *expected* error (e.g. the 503 when AI is unconfigured) and keep the pattern narrow.
- Stub AI with `stubAi(page)`; it records request bodies so assert what was sent. Use `onboard(page)` to skip Welcome.
- Query by role/label/text, not CSS classes. Labs: `page.frameLocator('iframe[title="<Lab> simulation"]')`.
- `serviceWorkers: 'block'` by default; `offline.spec.ts` opts in with `test.use({ serviceWorkers: 'allow' })`.
- Check `expectNoHorizontalOverflow(page)` for new pages.
- Never mark a test `.skip`/`.only` in a commit (CI sets `forbidOnly`). Never weaken an assertion to make it pass — find the bug.
- Record real results (counts, failures) in `docs/TEST_RESULTS.md`; never claim an unrun check.
- Backend: `makeApp()` in `test/helpers.js` gives a fresh database and, by default, a signed-in learner (`signedIn: false` for guests, `role: 'admin'` for super admins, or any role id such as `account_manager`; `fetchImpl` stubs outbound calls for integration tests). Test every new route for 401/403 as well as success.
- Accounts in e2e: the server starts with an in-memory database and a bootstrap admin; `e2e/global-setup.ts` sets its password. Use `createLearner()` and `signInViaApi()` from `e2e/accounts.ts`, with unique usernames (`uniqueName`), because projects run in parallel against one server. These are test-only values; never use real credentials.
- `stubAi(page)` also stubs `/v1/auth/session` (a signed-in stub learner) and echoes sync, so AI journeys need no real account.
- scrypt is deliberately slow (~0.5 s): give journeys that sign in several times a longer timeout instead of weakening the hash.
- The axe scan (`a11y.spec.ts`) must report no serious or critical violations; add new pages to its lists.

