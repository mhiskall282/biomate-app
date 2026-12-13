---
name: security-review
description: Use before any BioMate commit touching backend/, sims/bridge, headers, storage or dependencies, and before every release/push.
---
# Security review (read-only)

1. Secrets: `git diff --cached -U0 | grep -nE "sk-(proj-)?[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY"` and `git grep -nE` with the same pattern → must be empty. `git diff --cached --name-only | grep -iE "\.env($|\.)|\.env\.txt"` → only `.env.example`. Never open `backend/.env.txt`.
2. Browser has no provider URLs/keys: `grep -rnE "openai|ghananlp|googleapis" web/src` → only text, no fetch targets.
3. Routes: validated, size-limited, correct guard (`requireUser` / `requireRole('admin')` / `aiQuota`), CSRF guard on state changes; services enforce ownership and last-admin rules; error handler hides internals (`backend/src/app.js`).
4. Headers: `curl -sI http://localhost:4173/` → strict CSP, `nosniff`, no `x-powered-by`; `/sims/x.html` is the only `unsafe-inline` scope.
5. postMessage origin/source checks in `web/public/sims/bridge.js` and `web/src/pages/Labs.tsx`.
6. No `dangerouslySetInnerHTML`; AI text rendered as text.
7. `npm audit --omit=dev` in both packages = 0; note dev-only findings.
8. Privacy: nothing leaves device except on explicit learner action; UI says so.
Report by severity with file:line and fix.
