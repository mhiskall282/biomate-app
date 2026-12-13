# Working State

_Last updated: 2026-12-13_

- **Current milestone:** M0 Discovery complete → awaiting owner decisions D1–D8 (`MVP_ROADMAP.md`) before M1.
- **Current feature:** none.
- **Repo:** local git at `BioMate_2/BioMate`, branch `main`, baseline `a7c4451`. Not pushed. Remote `mhiskall282/biomate-app` is public and empty.
- **Completed:** reconnaissance, baseline runs, Playwright lab audit, audits, architecture, ADRs 0001–0005, roadmap, test strategy, DoD.
- **Outstanding:** D1–D8; M1 foundation (CLAUDE.md, `.claude/`, CI, test harness, dead-code removal).
- **Known failures:** Android build blocked (no SDK); Photosynthesis `compareExperiment` undefined; Transport lab offline break; backend default token/open relay; proxy mode 401.
- **Important decisions:** prototype docs moved to `docs/legacy/`; `.gitignore` hardened; `.gitattributes` forces LF (except `.bat`).
- **Files being modified:** docs only.
- **Last successful tests:** backend health/auth probes; 14/20 lab runs clean (see `TEST_RESULTS.md`).
- **Next actions:** owner answers D1–D8 → M1.
- **Workspace notes:** outer `BioMate_2/` (Android Studio template) and `BioMate_v1.0/.idea` are not part of the product and are not in git.
