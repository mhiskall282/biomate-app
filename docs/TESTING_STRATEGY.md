# BioMate — Testing Strategy (PWA)

Updated 2026-12-13 (replaces the native-app strategy). Rules for writing tests: `.claude/rules/testing.md`.

| Layer | Tool | Where | Command | Gate |
|---|---|---|---|---|
| Pure logic + IndexedDB store | vitest (node) + fake-indexeddb | `web/src/**/*.test.ts` | `cd web && npm test` | CI |
| Backend API | node:test + supertest, providers stubbed | `backend/test/` | `cd backend && npm test` | CI |
| Types / lint | tsc, eslint (react-hooks) | `web/` | `npm run typecheck`, `npm run lint` | CI |
| Journeys | Playwright, desktop + Pixel 7 projects, real backend serving `dist`, AI stubbed with `page.route` | `web/e2e/` | `npm run build && PW_CHANNEL=msedge npx playwright test` | CI (chromium) |
| Offline | Playwright with service workers allowed | `web/e2e/offline.spec.ts` | as above | CI |
| Secrets | `scripts/secret-scan.sh` | repo | pre-commit hook + CI | CI |

## Built-in guards on every E2E test
Fails on: any console error, any page error, any request to another origin. Pages are checked for horizontal overflow.

## Critical journeys
See `features/mvp-learner-journeys.md`. Each maps to a spec file.

## Manual checks before a release
- Real Android phone (Chrome): install to home screen, offline mode, camera capture on Identify, 200 % font.
- Live providers with real keys: one tutor answer, one quiz, one translation, one identification (production smoke test in `runbooks/deploy.md`).

## Regression policy
Every bug fix ships with a test that fails before the fix. Never weaken or skip a failing test to make CI pass.

## Evidence
Every run that matters is recorded in `TEST_RESULTS.md` with date, commit, command and counts, and limitations are stated.
