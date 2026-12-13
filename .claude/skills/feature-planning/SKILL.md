---
name: feature-planning
description: Use before implementing any new BioMate feature or significant change — produces a spec in docs/features/ with acceptance criteria, data/API impact and test plan.
---
# Feature planning

1. Problem and learner story (SHS student, low-end Android, intermittent data).
2. Acceptance criteria (Given/When/Then), including offline, error (503 not configured, 502 upstream, 429 limit) and empty states.
3. Impact:
   - UI: pages/components in `web/src/pages/`.
   - Data: IndexedDB store changes? (version bump in `web/src/data/db.ts`).
   - API: new/changed `/v1/*` route? (routes in `backend/src/routes/v1/`, client in `web/src/api/client.ts`; additive changes stay in v1, breaking ones need `/v2`).
   - Cost/abuse: does it call a provider? Signed-in + `aiQuota`, fixed caps.
   - Access and privacy: who may use it (guest / learner / admin)? Does it store new personal data (update `docs/PRIVACY.md`)?
   - Privacy: what leaves the device?
4. Tests: unit (`src/logic`, `store.test.ts`, `backend/test`) + Playwright journey.
5. Rollback: how to disable or revert.
6. Write `docs/features/<slug>.md`; if it changes architecture, draft an ADR. Owner decisions → list, don't assume.
