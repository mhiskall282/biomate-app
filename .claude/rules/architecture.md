# Architecture rules

- Two deployables only: `web/` (static PWA) and `backend/` (Express). The backend serves `web/dist` on the same origin — no CORS, no third-party origins in the browser.
- Provider access (OpenAI, Khaya, YouTube) exists only in `backend/src/providers/`. Routes in `backend/src/routes/v1.js` validate input (`src/validate.js`), build prompts server-side (`src/prompts.js`) and return `{...}` or `{error:{code,message}}`.
- Missing provider key → `notConfigured(feature)` → 503 `<feature>_not_configured`. Upstream failure → 502 `upstream_unavailable`. Never 200 with fake content.
- Cost controls stay on every AI route: `aiGuard` (per-IP rate limit + global daily cap), fixed `max_tokens`, fixed model, body limits (64 KB; 3 MB only for `/v1/identify`).
- Frontend layering: `pages/` → `components/` → `data/store.ts` / `api/client.ts` → `logic/` (pure, no I/O). `logic/` must never import from `data/`, `api/` or React.
- Only `web/src/api/client.ts` calls `fetch` against the backend. Only `web/src/data/` touches IndexedDB/localStorage (except `settings.tsx` for `biomate.settings.v1`).
- HTML labs live in `web/public/sims/` and talk to the app only through `bridge.js` postMessage. New lab methods must be added to both `bridge.js` and the handler in `web/src/pages/Labs.tsx` (validate `e.origin === location.origin` and `e.source === iframe.contentWindow`).
- SPA routes and static directories must not share a prefix (Workbox `cleanURLs` would serve the static file offline).
- Significant decisions → new ADR in `docs/adr/` (next number), linked from `docs/adr/README.md`. Superseding = new ADR + status update on the old one.
- `legacy/android-prototype/` is frozen; port ideas, never import code from it.
