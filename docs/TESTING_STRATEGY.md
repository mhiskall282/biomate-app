# BioMate — Testing Strategy

Baseline (2026-12-13): no meaningful automated tests exist (template `2+2` tests only). Coverage targets start with critical logic, not a global percentage.

## 1. Unit tests (JVM, JUnit 4 — already on the classpath)
Run: `./gradlew testDebugUnitTest`
- Pure learning logic: quiz grading, mastery level/confidence, review scheduling (boundaries 70/90, cap), streak/XP/badges with an injected clock and timezone.
- Request/response mapping, cache keys, validation helpers.
- Target: 100 % of branches in the pure learning-logic classes.

## 2. Integration tests
- **Room:** DAO + migration tests (instrumented; run on device/CI emulator when available — D2).
- **Backend:** `node:test` + `supertest` against the Express app with provider modules stubbed. Run: `cd backend && npm test`. Cover: valid request, invalid body (400), missing/wrong token (401), oversized body (413), rate limit (429), provider failure (502 `upstream_unavailable`), no stack trace leakage.
- **Contract:** Android DTOs vs backend JSON shapes — shared example payloads in `backend/test/fixtures/` used by both sides.

## 3. End-to-end
- **HTML labs (Playwright, Edge/Chromium):** `npm run test:labs` — load each lab, interact with every control, assert no page errors online **and offline**, bridge calls fire, no horizontal overflow at 390 px and 1280 px. Screenshots on failure.
- **Android journeys:** Compose UI tests (instrumented) for role choice, topic → lab, topic → quiz → mastery, trials export. Until a device/emulator is available these are executed manually from the checklist in §5 with screenshots.

## 4. Browser / device QA checklist
No unexpected console errors · no failed critical requests · no dead buttons · readable at 200 % font scale · no clipped layouts on a 360 dp phone · offline behaviour correct.

## 5. Critical journeys
1. First launch → choose role → Home (persisted after restart).
2. Topics → topic → open lab → interact → AI explain (online) / friendly offline message.
3. Topic → quiz → submit → mastery updated → review scheduled.
4. Lab → save trial → My Trials → export PDF → share.
5. Tutor: question → answer; backend down → readable error + retry.
6. Translate text → result; offline → queued message.

## 6. Regression policy
Every bug fix ships with a test that fails before the fix. Never delete or weaken a failing test without written justification in the PR.

## 7. Evidence
Every milestone run is recorded in `TEST_RESULTS.md` (date, commit, command, passed/failed/skipped, limitations).
