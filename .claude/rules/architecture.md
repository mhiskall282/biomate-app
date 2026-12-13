# Architecture rules

- Two deployables only: `web/` (static PWA) and `backend/` (Express). The backend serves `web/dist` on the same origin, so there is no CORS and no third-party origin in the browser.
- **Backend layers.** `routes/v1/*` (HTTP parsing and shaping only) → `services/*` (business rules, authorisation invariants) → `repositories/*` (all SQL, parameterised) → `db/` (pg or PGlite adapter, migrations). Providers in `providers/` are the only outbound code. Never put SQL in routes or rules in repositories.
- **API versioning.** Everything under `/v1`. Additive changes stay in v1; breaking changes get a new `/v2` router alongside. Errors are `{error:{code,message,details?}}`.
- Missing provider key → `notConfigured(feature)` → 503 `<feature>_not_configured`. Out of credit → 503 `<feature>_out_of_credit`. Upstream failure → 502 `upstream_unavailable`. Never 200 with fake content.
- **Guards.** AI routes: `requireUser`, `requirePasswordCurrent`, IP limit, `aiQuota` (per-user daily limit + persistent global cap), fixed model and `max_completion_tokens`, body limits (64 KB; 3 MB only for `/v1/identify`). Admin routes: `requirePermission(...)` with a permission from `services/permissions.js`; target-dependent rules (`canManage`, `canAssign`, not-self) in services. Every state-changing `/v1` request passes `csrfGuard`.
- `createApp({ config, providers, db })` composes everything; tests inject in-memory PGlite and stub providers.
- **Frontend layering.** `pages/` → `components/` → `auth.tsx` / `settings.tsx` / `data/store.ts` / `api/client.ts` → `logic/` (pure, no I/O). `logic/` must never import from `data/`, `api/` or React.
- Only `web/src/api/client.ts` calls `fetch` against the backend. Only `web/src/data/` touches IndexedDB; localStorage is used only by `settings.tsx` (`biomate.settings.v1`) and `auth.tsx` (`biomate.account.v1`, non-secret profile).
- HTML labs live in `web/public/sims/` and talk to the app only through `bridge.js` postMessage. New lab methods go in both `bridge.js` and the handler in `web/src/pages/Labs.tsx` (validate `e.origin` and `e.source`).
- 3D lives in `web/src/three/`, lazy-loaded through `three/lazy.tsx`; it must dispose GPU resources on unmount and provide a parts list as the accessible equivalent.
- SPA routes and static directories must not share a prefix (Workbox would serve the static file offline).
- Significant decisions → new ADR in `docs/adr/` (next number), linked from `docs/adr/README.md`. Superseding = new ADR + status update on the old one.
- `legacy/android-prototype/` is frozen; port ideas, never import code from it.
