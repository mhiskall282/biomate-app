# Testing rules

| Layer | Tool | Location | Command |
|---|---|---|---|
| Backend API | node:test + supertest | `backend/test/*.test.js` | `cd backend && npm test` |
| Web logic + store | vitest (node env) + fake-indexeddb | `web/src/**/*.test.ts` | `cd web && npm test` |
| Journeys | Playwright (desktop + mobile projects) | `web/e2e/*.spec.ts` | `cd web && npm run build && PW_CHANNEL=msedge npx playwright test` |

- Every bug fix gets a regression test at the lowest layer that reproduces it.
- Backend tests stub providers via `createApp({ providers })` — never call real OpenAI/Khaya/YouTube in tests; no keys in CI.
- E2E: import `test`/`expect` from `./fixtures`. Its auto fixtures fail the test on any console error, page error or request to another origin. Use `allowConsole(/pattern/)` only for an *expected* error (e.g. the 503 when AI is unconfigured) and keep the pattern narrow.
- Stub AI with `stubAi(page)`; it records request bodies so assert what was sent. Use `onboard(page)` to skip Welcome.
- Query by role/label/text, not CSS classes. Labs: `page.frameLocator('iframe[title="<Lab> simulation"]')`.
- `serviceWorkers: 'block'` by default; `offline.spec.ts` opts in with `test.use({ serviceWorkers: 'allow' })`.
- Check `expectNoHorizontalOverflow(page)` for new pages.
- Never mark a test `.skip`/`.only` in a commit (CI sets `forbidOnly`). Never weaken an assertion to make it pass — find the bug.
- Record real results (counts, failures) in `docs/TEST_RESULTS.md`; never claim an unrun check.
