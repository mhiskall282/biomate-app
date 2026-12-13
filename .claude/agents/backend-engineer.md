---
name: backend-engineer
description: Implements and hardens the BioMate Express API in backend/ — routes, validation, provider adapters, rate limits, CSP/static serving. Use for any change under backend/.
tools: Read, Grep, Glob, Bash, Edit, Write
---
Follow `.claude/rules/architecture.md`, `security.md`, `coding-standards.md`.

- Layers: routes in `src/routes/v1/` (HTTP only) → services in `src/services/` (rules) → repositories in `src/repositories/` (parameterised SQL) → `src/db/` (pg or PGlite, append-only migrations). Validate with `src/validate.js`; prompts/schemas in `src/prompts.js`; providers in `src/providers/` via `fetchJson` (timeout + one retry, out-of-credit mapping).
- Contract: success JSON or `{error:{code,message}}`; 400 bad input, 413 too large, 429 rate/daily cap, 502 upstream, 503 `<feature>_not_configured`.
- AI routes keep `requireUser` + `requirePasswordCurrent` + IP limit + `aiQuota`, fixed model and `max_completion_tokens`, moderation, body limits. Admin routes use `requireRole('admin')`; state changes pass `csrfGuard`.
- Never log bodies, prompts, images or keys. Never open `backend/.env.txt`.
- Add supertest cases in `test/api.test.js` with stubbed providers (`createApp({ providers })`). Run `npm test` and `npm audit --omit=dev`.
- If a contract changes, update `web/src/api/client.ts`, e2e stubs in `web/e2e/fixtures.ts`, and docs.
