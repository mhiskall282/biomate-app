# Working state

Updated 2026-12-13 (v1.2: roles and permissions, integrations in the admin dashboard). Evidence: [TEST_RESULTS.md](TEST_RESULTS.md).

## Works (verified by automated tests and/or in a browser)

- **Learning (offline, no account needed):** 24 topics, 7 labs, 7 interactive 3D models and the live 3D enzyme, glossary, progress, mastery, spaced review, XP, streaks, badges, saved trials with print/PDF.
- **Accounts:** sign-in, lockout, forced change of temporary passwords, role-based sessions, sign-out that wipes the device, optional self-registration with consent.
- **Administration:** overview stats, user search and filters, add one user or a class with printable one-time passwords, rename, reset password, unlock, disable/enable, change role, delete, audit log, server settings. Last-super-admin protection.
- **Roles and permissions (ADR-0010):** 11 permissions in 6 groups; built-in Super administrator and Learner; editable starter roles (Administrator, Account manager, Support, Auditor); role editor with grouped checkboxes; permission-gated admin tabs and routes; escalation rules enforced on the server.
- **Integrations (ADR-0011):** OpenAI, Khaya and YouTube keys added, tested, switched off or removed in Admin → Integrations; encrypted at rest; applied without restart; audited.
- **My account:** display name, password change (other devices signed out), settings saved to the account, device list with remote sign-out, data export, account deletion, privacy notice.
- **Sync:** progress, reviews, trials, specimens and game state merge across devices (deterministic, tested).
- **Backend:** `/v1` API in layers (routes → services → repositories), PostgreSQL schema with migrations, PGlite fallback, per-user AI quota and persistent global cap, retention purge, graceful shutdown, `/health` with DB readiness, `create-admin` CLI.
- **Live integrations checked 2026-12-13:** OpenAI key valid, moderation works, chat reaches OpenAI and reports out-of-credit honestly; Have I Been Pwned check rejects a breached password.
- **Browsers:** Chromium/Edge desktop and mobile, Firefox, WebKit (iPhone 14 profile). axe: no serious or critical violations on 18 pages.

## Needs owner action

1. **Add OpenAI credit** (the account has none). Without it, AI answers, quizzes and identification show "out of credit".
2. **Khaya and YouTube keys** for translation and video suggestions: add and test them in Admin → Integrations ([guide](guides/admin/integrations.md)). Real keys have not been tested against these providers here; Test connection is covered with stubbed responses.
2a. **Set `SETTINGS_ENCRYPTION_KEY`** in production and back it up separately.
3. **Rotate the OpenAI key before public launch**, delete `backend/.env.txt`, set a project budget.
4. **Deploy** with PostgreSQL and HTTPS ([runbooks/deploy.md](runbooks/deploy.md)), create the first admin ([runbooks/administration.md](runbooks/administration.md)), schedule backups.
5. **Privacy checklist** in [PRIVACY.md](PRIVACY.md) (controller named, guardian consent process).

## Not verified

- AI answer quality with `gpt-6-luna` (no credit to call it).
- Khaya and YouTube live calls (no keys).
- The real PostgreSQL (`pg`) path runs only in CI (`backend-postgres` job); no Postgres on the dev machine.
- A real Android phone or iPhone (install to home screen, camera capture, performance on low-end devices).
- Manual screen-reader testing (TalkBack, VoiceOver).
- The built-in browser pane of the desktop app refuses to register the service worker. Edge, Firefox and WebKit register it (offline e2e passes).

## Next steps

1. Owner actions 1–5.
2. One session on a low-end Android phone and an iPhone: sign in, quiz, labs, 3D models, offline, sign out.
3. Post-MVP: teacher/class view of progress, password reset by email (needs email collection, so a privacy decision), PGlite→PostgreSQL migration tool, content review workflow for AI answers.
