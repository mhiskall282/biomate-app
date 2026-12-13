# ADR-0010: Roles with granular permissions

**Status:** Accepted (2026-12-13). Extends ADR-0007, whose two fixed roles (`admin`, `learner`) it replaces.

## Context

Schools and organisations running BioMate need more than "administrator or learner". Account managers enrol classes, support staff unlock accounts, inspectors need read-only visibility, and API keys (which spend money) should be limited to very few people. The owner asked for administrators to create roles, tick their permissions, and have each person see only the dashboards their role allows, as a tech startup's admin console would.

## Decision

- **Permissions are fixed in code** (`backend/src/services/permissions.js`): 11 permissions in 6 groups (dashboard, users, roles, audit, settings, integrations). Code defines what can be checked; data can't invent permissions.
- **Roles are data** (`roles` table, migration 002): a name, a description and a list of permission ids. Each user has exactly one role (`users.role` is a foreign key to `roles.id`).
- **Two built-in roles** can't be edited or deleted:
  - `admin` (Super administrator): always *every* permission, including future ones; computed in code, not stored.
  - `learner`: no permissions.
- **Four starter roles** (Administrator, Account manager, Support, Auditor) are seeded once by the application (`rolesService.seedDefaults`, recorded in `app_settings.defaultRolesSeeded`) and are fully editable or deletable.
- **Enforcement on the server:**
  - every admin route declares its permission (`requirePermission`)
  - field-level checks run in services (renaming needs `users.edit`; changing a role needs `users.assign_roles`)
  - the UI hides what you can't use, but that is only a convenience
- **Escalation rules** (services and tests):
  1. you can grant only permissions you hold;
  2. you can't edit your own role;
  3. you can't edit or delete roles, or manage users, whose permissions exceed yours;
  4. only super administrators assign or manage the Super administrator role;
  5. at least one active super administrator must remain.
- Permissions are read with the user on every request (users join roles), so a role edit applies **immediately**. A user's role change also revokes their sessions.
- **Staff** = anyone with at least one permission. Staff get the short admin session (30 minutes idle, 8 hours maximum).

## Consequences

- Fine-grained, auditable delegation (role changes record the permissions before and after).
- One extra join per authenticated request (cheap; `roles` is tiny).
- New permissions require a code change, which is intentional: each needs a guarded route and tests.
- A user has one role, not several. Composite needs are met by creating a role with the union of permissions, which keeps reasoning about access simple.
- Groups of *users* (classes) are not modelled yet; a teacher-scoped view of one class is future work.
