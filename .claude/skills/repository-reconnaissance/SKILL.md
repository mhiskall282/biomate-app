---
name: repository-reconnaissance
description: Use at the start of any BioMate task or session to orient — current state, structure, what runs, what's broken — before changing anything.
---
# Repository reconnaissance (read-only)

1. `git status --short && git log --oneline -10` — note uncommitted work; never discard it.
2. Read `CLAUDE.md`, `docs/WORKING_STATE.md`, `docs/MVP_ROADMAP.md`, latest `docs/TEST_RESULTS.md`.
3. Map the area you'll touch: `web/src/{pages,components,data,logic,api}`, `web/public/sims/`, `backend/src/{routes,providers}`.
4. Baseline checks (record real output):
   - `cd backend && npm test`
   - `cd web && npm run typecheck && npm run lint && npm test && npm run build`
5. Check env presence by name only: `grep -oE "^[A-Z_]+=" backend/.env 2>/dev/null` — never print values; never open `backend/.env.txt`.
6. Summarise: facts observed, assumptions (labelled), risks, open questions for the owner.
