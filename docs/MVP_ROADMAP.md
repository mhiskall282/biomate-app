# BioMate — MVP Roadmap (PWA)

Updated 2026-12-13. "Verified" means the evidence is recorded in `TEST_RESULTS.md`. The native-app plan was replaced by [ADR-0006](adr/0006-progressive-web-app.md).

## Decisions

| # | Decision | Status |
|---|---|---|
| D1 | Install the Android SDK | **No longer needed** (PWA) |
| D2 | Android device or emulator for verification | **No longer needed.** Verified in Edge with Playwright, desktop and mobile emulation. A real-phone check is still recommended (see M6) |
| D3 | The OpenAI key found in `backend/.env.txt` | Owner (2026-12-13): never published; use it for development (now in git-ignored `backend/.env`). **Rotate before public launch.** The account needs credit |
| D4 | Defer the live classroom, iOS, image generation, and the Heart and Ecosystem labs | Approved |
| D5 | No accounts in the MVP (ADR-0004) | **Superseded (owner, 2026-12-13):** accounts, administration, sync and privacy controls (ADR-0007), PostgreSQL/PGlite (ADR-0008) |
| D6 | Keep the Node backend (ADR-0003) | Approved |
| D7 | Push to the public repo `mhiskall282/biomate-app` | Approved by the owner ("auto approve"). The repo contains no secrets (scanned) |
| D8 | Backend hosting and the OpenAI monthly budget cap | **OPEN: owner chooses** |
| D9 | PWA instead of the native app | Approved (owner, 2026-12-13): ADR-0006 |
| D10 | Interactive 3D with three.js | Approved (owner, 2026-12-13): ADR-0009 |
| D11 | Live integrations: OpenAI (key given), Khaya and YouTube (keys pending) | OpenAI integrated and checked live (no credit); Khaya/YouTube await keys |

## Milestones

| Milestone | Scope | Status |
|---|---|---|
| M0 Discovery | Audits, risk register, baseline tests | ✅ Done (`a7c4451`, `947c96d`) |
| M1 Foundation | PWA decision, legacy move, CI, secret scan, `.claude/` rules, agents and skills | ✅ Done |
| M2 Core learner experience | Topics, 7 labs, quiz → mastery → review, trials, welcome screen, offline | ✅ Done, verified with Playwright |
| M3 Backend and data integrity | Hardened v1 API, IndexedDB with transactions | ✅ Done (26 backend tests, 5 store tests) |
| M4 Frontend completion | Loading, empty, error and offline states; text size and contrast; mobile layout | ✅ Done (automated overflow and console checks) |
| M5 Quality and security | Dependency audit, CSP, security review of the diff, docs | ✅ Done (see `TEST_RESULTS.md`) |
| M7 Accounts, administration, privacy | Auth, admin console, sync, export/erasure, audit, PostgreSQL, `/v1` layering | ✅ Done (67 backend tests, 43 web unit tests, Playwright accounts + axe) |
| M8 3D | 7 three.js models, 3D enzyme, DNA hero, offline | ✅ Done (models e2e, unit tests) |
| M6 Release readiness | Deploy with real keys (needs D3 and D8), check on a real Android phone, confirm the Khaya contract (R-11), production smoke test | ⏳ Blocked on owner actions: OpenAI credit, Khaya/YouTube keys, D8 hosting, key rotation |

## After the MVP (not started)
- Teacher classroom view of learner progress (accounts exist now; needs a teacher role and a privacy review).
- Password reset by email (requires collecting email: privacy decision).
- PGlite → PostgreSQL migration tool.
- Heart and Ecosystem labs.
- Curriculum-grounded answers using retrieval over approved notes (R-14).
- A "report this answer" path for AI responses.
