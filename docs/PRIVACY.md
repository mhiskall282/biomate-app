# Privacy and data protection

For operators of a BioMate server (a school, district or organisation). The learner-facing notice is in the app at `/privacy` (`web/src/pages/Account.tsx`, `Privacy`); keep both in step. This is engineering guidance, not legal advice: have the controller's data protection lead review it before launch.

## Legal frame

- **Ghana Data Protection Act, 2012 (Act 843).** The organisation running the server is the data controller. Register with the Data Protection Commission if Act 843 requires it of you.
- **Children.** Most learners are under 18. Act 843 treats a child's personal data as special personal data, so processing needs a lawful basis such as consent from a parent or guardian. BioMate records the learner's own acceptance of the notice (`consent_at`) and a guardian-consent flag (`guardian_consent`) for self-registered accounts. For accounts an administrator creates, the school collects guardian consent through its own enrolment process; record that before creating accounts.
- **Data minimisation (Act 843 data quality and retention principles).** BioMate asks for a username and display name only. No email, phone number, date of birth, location, photo of the learner, advertising ID or analytics.

## Data inventory

| Data | Where | Purpose | Retention | Who can see it |
|---|---|---|---|---|
| Username, display name, role, status | `users` | sign-in, identification | until the account is deleted | the user; staff with `users.view` |
| Password hash (scrypt) | `users.password_hash` | sign-in | until changed or deleted | nobody (one-way) |
| Lockout counters, last sign-in | `users` | security | until deleted | admins |
| Consent timestamp, guardian-consent flag | `users` | lawful basis | until deleted | admins |
| Settings (text size, contrast) | `users.settings` | accessibility | until deleted | the user |
| Learning state (progress, reviews, trials, specimens, XP, badges) | `learning_state` | backup, use on other devices | until deleted | the user; admins see summary counts only |
| Sessions (token hash, user agent, times) | `sessions` | stay signed in, sign out other devices | until expiry or sign-out; purged every 6 h | the user |
| Audit log (who did what to which account, when) | `audit_log` | security, accountability | admin setting, default 365 days; names anonymised on erasure | admins |
| AI request counts per day | `ai_usage` | fair use, cost | 90 days | admins (totals) |
| Guest learner data | browser IndexedDB on the device | offline learning | until the learner deletes it | the device user |

**Not stored:** tutor questions and answers, quiz prompts, photos for identification, text sent for translation, video searches. They pass through the server to the provider and are not logged (request logs record method, path, status and duration only).

## Processors (third parties)

| Provider | Receives | Notes |
|---|---|---|
| OpenAI | question text, topic context, photo for identification | never the username or display name. Per OpenAI's API data policy, API inputs are not used for training by default and may be retained up to 30 days for abuse monitoring. Check the current terms and your organisation's agreement before launch. |
| Khaya (GhanaNLP) | text to translate | per Khaya's terms |
| YouTube Data API (Google) | topic name as a search query | no learner identifier |
| Have I Been Pwned (Pwned Passwords) | first 5 hex characters of the SHA-1 of a new password (k-anonymity) | can be disabled with `PWNED_PASSWORD_CHECK=0` |

API keys for these providers are configured by the server operator (environment) or by staff with the `integrations.manage` permission in the admin dashboard. Dashboard keys are encrypted at rest (AES-256-GCM) and never shown again or logged. The audit log records who changed or tested a key, and when.

Staff access to personal data depends on their role's permissions (see [roles and permissions](guides/admin/roles-and-permissions.md)). Only roles with `users.view` see the user list and progress summaries; only `users.delete` can erase accounts; only `audit.view` sees the audit log.

Data transfers abroad: OpenAI and Google process data outside Ghana. Record this in your processing register and in the notice if Act 843 requires it.

## Data subject rights: how BioMate supports them

| Right | In the app | Admin / operator |
|---|---|---|
| Access | **My account → Download my data** (`GET /v1/me/export`, JSON) | admin views the account and progress summary |
| Correction | change display name; ask an admin to change other fields | admin edits the display name, role or status |
| Erasure | **My account → Delete my account** (password required) | admin deletes the account; audit entries are kept but the name is replaced with `[deleted user]` |
| Objection / withdrawal of consent | delete the account, or keep using BioMate without one | disable or delete the account |

Deleting an account removes `users`, `sessions`, `learning_state` and `ai_usage` rows in one transaction (foreign keys cascade). Database backups still contain the data until they rotate out (see [runbooks/backup-restore.md](runbooks/backup-restore.md)), so state your backup retention in the notice.

## Security measures (summary)

scrypt password hashing, 15-character minimum, breached-password check, account lockout, hashed session tokens with short admin sessions, CSRF defence, strict CSP, HTTPS in production, least-privilege roles, audit logging, retention purge, secrets only in the server environment. Details: [ARCHITECTURE.md §4](ARCHITECTURE.md#4-security-design).

## Breach response

1. Contain: stop the service or revoke access; rotate secrets ([runbooks/key-rotation.md](runbooks/key-rotation.md)). To end all sessions at once, run `DELETE FROM sessions;` on the database.
2. Assess what data and which people are affected (use the audit log and server logs).
3. Notify the Data Protection Commission and the affected people (or their guardians) as Act 843 requires, as soon as reasonably possible.
4. Fix the cause, add a regression test, and write a post-incident review.

## Before launch checklist

- [ ] Controller named in the in-app notice; contact route for data requests
- [ ] Guardian consent collected for every learner account the school creates
- [ ] HTTPS with `NODE_ENV=production`; `PUBLIC_ORIGIN` set
- [ ] Backups encrypted, access-controlled, with a stated retention
- [ ] OpenAI organisation data controls reviewed; usage and budget limits set
- [ ] Audit retention setting chosen (Admin → Settings)
