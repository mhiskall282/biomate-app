---
name: backend-development
description: Use when adding or changing BioMate API routes, provider adapters, validation, limits, headers or static serving in backend/.
---
# Backend development

1. Route in `backend/src/routes/v1/<area>.js` (HTTP only): validate with `src/validate.js` helpers; put rules in a service and SQL in a repository; schema changes as a new migration `src/db/migrations/NNN_*.sql`.
2. Provider missing → `throw notConfigured('<feature>')` (503). Upstream error → `upstreamUnavailable()` (502). Bad input → `badRequest()` (400).
3. Prompts/schemas in `src/prompts.js`; learner text inside `<learner_data>`; strict JSON schema for structured output; validate output server-side.
4. AI routes go behind the `aiGuard` chain in `routes/v1/index.js` (requireUser, requirePasswordCurrent, IP limit, aiQuota); keep fixed `max_completion_tokens` and model; respect body limits in `src/app.js`. Admin routes: `requireRole('admin')` + an audit entry.
5. Provider HTTP via `src/providers/http.js` `fetchJson` (timeout, single retry). No logging of bodies or keys.
6. Tests in `backend/test/api.test.js` with stub providers: success, validation 400, 503 unconfigured, 502 upstream, rate limit.
7. `cd backend && npm test && npm audit --omit=dev`.
8. Update `web/src/api/client.ts`, `web/e2e/fixtures.ts` stubs, `backend/.env.example` (placeholders only) and docs if contract/config changed.
