# BioMate — MVP Roadmap

Updated 2026-12-13. A milestone starts only when its prerequisites are met. "Verified" means evidence recorded in `TEST_RESULTS.md`.

## Decisions requiring owner approval
| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| D1 | Install Android SDK command-line tools on this workstation (~1–2 GB download incl. Gradle caches; 16 GB free) | Approve | M1 compile/unit/lint locally |
| D2 | Runtime verification device: USB Android phone with developer mode, **or** enable CPU virtualization in BIOS for an emulator | Phone over USB | M2–M5 on-device checks |
| D3 | Rotate the OpenAI key found in `backend-example/.env.txt` | Do it now | Any backend deployment |
| D4 | MVP scope: defer live classroom, iOS, image generation, Heart/Ecosystem labs | Approve | M2 scope |
| D5 | No accounts in MVP (ADR-0004) | Approve | M2 |
| D6 | Backend stack: harden Node (ADR-0003) vs rewrite in Spring Boot | Node for MVP | M3 |
| D7 | Push to public repo `mhiskall282/biomate-app` (code becomes public) | Approve after D3 | M1 push |
| D8 | Backend hosting + OpenAI project monthly budget cap | Owner chooses host and cap | M6 |

## Milestone 0 — Discovery ✅
Objectives: understand the product and baseline. Evidence: `PRODUCT_AUDIT.md`, `ENGINEERING_AUDIT.md`, `RISK_REGISTER.md`, `TEST_RESULTS.md` (baseline), baseline commit `a7c4451`.

## Milestone 1 — Foundation
- **Objectives:** reproducible builds, guardrails, test harness, CI.
- **Tasks:** `CLAUDE.md`, `.claude/` rules/agents/skills; SDK install (D1); fix `sdk.dir`; remove dead code (E-08) in one commit; JVM unit-test setup; Playwright lab tests; backend tests; GitHub Actions (Android build+unit+lint, backend test+audit, labs e2e, secret scan).
- **Dependencies:** D1, D7.
- **Acceptance:** `./gradlew assembleDebug testDebugUnitTest lintDebug` green locally and in CI; `npm test` green; Playwright suite green; no secrets in history.
- **Risks:** R-12. **Evidence:** CI run links + `TEST_RESULTS.md`.

## Milestone 2 — Core learner experience
- **Objectives:** every MVP journey reachable and honest.
- **Tasks:** fix Photosynthesis compare + Transport offline (bundle Chart.js); route Quiz (from topic) and Trials; persisted role chooser + settings; remove "coming soon"/misleading copy; extract pure learning logic + fix E-11 bugs with tests.
- **Dependencies:** M1. D4, D5.
- **Acceptance:** each journey in `TESTING_STRATEGY.md` §5 passes; unit tests for grading/mastery/review/XP.

## Milestone 3 — Backend & data integrity
- **Objectives:** safe AI access, durable local data.
- **Tasks:** backend v1 API per `ARCHITECTURE.md` §8 with validation, rate limit, helmet, error contract, tests; Android `BackendClient` + interceptor; remove keys from `BuildConfig`; Room schema export + migrations; transactions; queue fixes.
- **Dependencies:** M1, D3, D6.
- **Acceptance:** backend tests cover 400/401/429/502 paths; APK contains no provider keys (verified by inspecting `BuildConfig`); migration v3→v4 test.

## Milestone 4 — Frontend completion
- Loading/empty/error/offline states on every async screen; accessibility pass (content descriptions, touch targets, font scaling); responsive check on small phones. **Dependencies:** M2, M3. **Acceptance:** device checklist signed off with screenshots (D2).

## Milestone 5 — Quality & security
- Security review of diff since baseline; dependency audit; WebView hardening; R8 release build; performance spot-check. **Acceptance:** no open P0/P1 findings.

## Milestone 6 — Release readiness
- Backend deployed (D8); signed release AAB; runbooks (deploy, rollback, key rotation); README/SETUP rewritten; release checklist. **Acceptance:** Definition of Done (release) met.
