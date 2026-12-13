# ADR-0007: Learner accounts, administration and server-side data

Status: Accepted (owner request, 2026-12-13) · Supersedes: ADR-0004 · Date: 2026-12-13 · The two fixed roles are extended by [ADR-0010](0010-roles-and-granular-permissions.md) (roles with granular permissions)

## Context
The owner asked for authentication, account administration, user settings and data privacy run by an administrator, typically a school. The MVP had no accounts (ADR-0004), so progress was stuck on one device, and nobody could manage learners or bound AI cost per person. Most learners are minors, which raises the bar for privacy and security.

## Decision
- **Who creates accounts.** Two roles: `admin` and `learner`. Admins create accounts, one at a time or in bulk. Self-registration is **off by default**; an admin can switch it on. The first admin is created from the server command line (`npm run create-admin`), never through a public endpoint.
- **Sign-in.** Username and password. Learners don't need an email address, which keeps personal data to a minimum.
- **Password storage.** Passwords are hashed with `crypto.scrypt` (N=2^17, r=8, p=1, 16-byte salt), following the OWASP Password Storage Cheat Sheet. No native dependency is needed.
- **Password policy.** At least 15 characters (counted in Unicode code points), at most 128. Must not contain the username and must not be on a common-password blocklist. Optionally checked against Have I Been Pwned by k-anonymity range query (`PWNED_PASSWORD_CHECK`, fails open). No composition rules or forced periodic rotation, following NIST SP 800-63B-4 for single-factor password authentication. Temporary passwords are random four-word passphrases plus two digits, generated from a CSPRNG.
- **Admin resets.** An admin reset issues a one-time temporary password and forces a change at next sign-in.
- **Sessions.** Server-side sessions use an opaque 256-bit random ID in a `__Host-`-style cookie: `HttpOnly`, `SameSite=Lax`, `Secure` in production, path `/`. The database stores only the SHA-256 of the session ID. Timeouts depend on role: learners 7 days idle or 30 days total; administrators 30 minutes idle or 8 hours total (configurable). Disabling a user or changing their role ends their sessions immediately. A password change or reset revokes the user's other sessions.
- **Brute force.** Five failed sign-ins lock the account for 15 minutes; a per-IP rate limit also applies to auth routes. When the username doesn't exist, the server still checks the password against a dummy hash, so response times don't reveal which usernames exist.
- **CSRF.** `SameSite=Lax` cookies, plus a check on state-changing requests: they must send JSON, and their `Origin` and `Sec-Fetch-Site` must be same-origin.
- **AI access needs an account.** Each user gets a daily quota (admin setting), and a persistent global daily cap applies on top. Guests keep all offline features: topics, labs, glossary and local progress.
- **Sync.** Signed-in learners sync progress, reviews, trials, specimens, game state and settings. The client sends its state and the server merges it deterministically:
  - per-topic attempts and best scores use the maximum
  - everything else uses the latest record
  - trials and specimens are combined by UUID
  - XP uses the maximum and badges are combined
  The merged state comes back to the client. The merge is idempotent and order-independent, and unit-tested.
- **Shared devices.** Signing out wipes local learner data. This matters in schools, where devices are shared.
- **Data protection rights,** in line with Ghana's Data Protection Act 2012 (Act 843):
  - privacy notice and consent at sign-up, including a guardian-consent statement for under-18s
  - "download my data" as JSON
  - "delete my account", which erases the user's data
  - correction through profile edits
  - admin actions recorded in an audit log; passwords never shown to anyone
  - retention: expired sessions purged, audit entries kept for N days (admin setting), AI usage counters kept for 90 days
  - AI questions and photos are never stored on our server
- **API layout.** All endpoints are versioned under `/v1`, split into `auth`, `me`, `admin`, `ai` and `system`. The server is layered as routes → services → repositories → database and providers.

## Consequences
- The server now holds personal data, so backups, the deploy runbook and the privacy notice must be maintained. Registration with Ghana's Data Protection Commission is the operator's responsibility (see `docs/PRIVACY.md`).
- Guests lose AI features, a deliberate trade for cost control and accountability.
- Teacher and classroom roles can be added later on the same role model.
