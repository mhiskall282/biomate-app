# Security rules

- **Secrets:** only in the server environment (`backend/.env`, host secret store). `backend/.env.example` holds placeholders only. Never read, print or commit `backend/.env` or `backend/.env.txt`; check presence by variable name.
- **Blocking secret scan** before every commit (see CLAUDE.md). A hit aborts the commit; fix it, don't bypass.
- **No provider calls from the browser.** No API keys or tokens in `web/` or `VITE_*` variables.
- **Passwords (ADR-0007):** scrypt N=2^17 r=8 p=1; 15–128 code points; blocklist; not containing the username; optional HIBP k-anonymity check; temporary passwords are CSPRNG passphrases and must be changed. Never log passwords, never return hashes (`toPublicUser`).
- **Sessions:** 256-bit random token, only SHA-256 stored; HttpOnly, SameSite=Lax, Secure + `__Host-` over HTTPS; role-based idle/absolute limits; revoke on password change, reset, disable and role change.
- **Brute force:** lockout after 5 failures for 15 min, auth IP rate limit, identical errors and dummy hashing for unknown users.
- **CSRF:** `csrfGuard` on `/v1` (Fetch Metadata + Origin/`PUBLIC_ORIGIN` + JSON-only bodies). No CORS.
- **Authorisation (ADR-0010):** `requirePermission(...)` on admin routes. Services enforce: grant only permissions you hold; never edit your own role; manage only users/roles whose permissions are a subset of yours; only super admins manage `admin`; never remove the last active super admin; no self-demotion/disable/delete. `/me` routes act only on `req.user`.
- **Dashboard API keys (ADR-0011):** AES-256-GCM via `security/secretBox.js` with `SETTINGS_ENCRYPTION_KEY` (provider as AAD). Never return, log or audit key material; only `last4`. Test calls must be minimal.
- **Abuse/cost:** per-user daily AI quota + persistent global cap, per-IP limits, body size limits, fixed model and token caps, moderation of tutor input and output. `TRUST_PROXY=1` only behind exactly one proxy, with the Node port unreachable from outside.
- **Prompt injection:** learner text goes inside `<learner_data>` tags and the system prompt treats it as data. Structured outputs use strict JSON schema and are validated server-side.
- **Headers:** helmet everywhere; strict CSP (`script-src 'self'`, `connect-src 'self'`, `img-src` adds only `data:`, `blob:`, `https://i.ytimg.com`); only `/sims/*` gets `'unsafe-inline'`; `upgrade-insecure-requests` only over HTTPS. No `x-powered-by`.
- **postMessage:** validate `origin` and `source` on both sides; ignore unknown methods; never `eval` message data.
- **Rendering:** React escapes text; never use `dangerouslySetInnerHTML` with AI or user content.
- **Privacy:** no analytics, no third-party scripts or fonts. Collect no email, phone or date of birth without a privacy decision. Keep `docs/PRIVACY.md` and the in-app notice accurate. Logs never contain request bodies, prompts, images, passwords or tokens.
- **Dependencies:** `npm audit --omit=dev` must report 0 high for both packages.
- The repo is public: no employer or internal infrastructure details.
