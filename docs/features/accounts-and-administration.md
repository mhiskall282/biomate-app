# Feature: accounts, administration, settings and privacy

Decision: [ADR-0007](../adr/0007-accounts-and-administration.md). Storage: [ADR-0008](../adr/0008-postgresql-with-pglite.md).

## Goal

A school can run BioMate for its learners: administrators create and manage accounts, learners keep their progress across devices and use AI help within a fair daily limit, and everyone can see, download and delete their data. Learning without an account stays possible.

## User stories and acceptance criteria

| # | Story | Acceptance (✔ = automated test) |
|---|---|---|
| A1 | As the operator I create the first administrator from the server console | `npm run create-admin -- <user>` prints a one-time passphrase; forced change at first sign-in ✔ (`BOOTSTRAP_ADMIN_*` for CI/containers) |
| A2 | As an admin I add a learner or a whole class | single and bulk (≤ 200, all-or-nothing) creation; temporary passphrases shown once, printable ✔ |
| A3 | As an admin I manage accounts | search/filter/paginate; rename; reset password; unlock; disable (ends sessions); change role; delete with typed confirmation ✔ |
| A4 | As an admin I can't lock everyone out | cannot disable, demote or delete yourself or the last active admin ✔ |
| A5 | As an admin I see what happened | audit log of sign-ins, lockouts, password changes and admin actions, filterable ✔ |
| A6 | As an admin I control the server | registration on/off, AI requests per learner per day, audit retention ✔ |
| L1 | As a learner I sign in and stay signed in on my phone | 7-day idle / 30-day session; one generic error for bad credentials; lockout after 5 failures ✔ |
| L2 | As a learner my progress follows me | sync on sign-in, foreground, after changes, on demand; merge never loses either device's work ✔ |
| L3 | As a learner on a shared phone, signing out leaves nothing behind | sign-out syncs, ends the session and wipes IndexedDB and the cached profile ✔ |
| L4 | As a learner I manage my account | display name, password (other devices signed out), text size/contrast saved to the account, list and sign out devices ✔ |
| L5 | As a learner I control my data | download all data as JSON; delete account with password ✔; read the privacy notice ✔ |
| L6 | As a guest I still learn | topics, labs, 3D, glossary, progress work without an account; AI features explain why they need one ✔ |
| R1 | As a visitor I can create my own account if the school allows it | closed by default; requires consent; can't create admins ✔ |

## API

See [ARCHITECTURE.md §3](../ARCHITECTURE.md#endpoints).

## Tests

- Backend: `backend/test/accounts.test.js` (HTTP journeys), `backend/test/units.test.js` (passwords, merge properties, migrations).
- Web unit: `web/src/data/sync.test.ts` (IndexedDB v1→v2 migration, export/import, tombstones, class-list parsing).
- E2E: `web/e2e/accounts.spec.ts`, `web/e2e/roles.spec.ts`, `web/e2e/a11y.spec.ts`.
- Roles, permissions and integrations: `backend/test/rbac.test.js`; specs in ADR-0010 and ADR-0011; admin guides in `docs/guides/admin/`.
