# Security rules

- **Secrets:** only in server env (`backend/.env`, host secret store). `backend/.env.example` holds placeholders only. `backend/.env.txt` contains a leaked real OpenAI key: never read, print or commit it; the owner must revoke/rotate it (decision D3). Check presence by variable name, never value.
- **Blocking secret scan** before every commit (see CLAUDE.md). A hit aborts the commit; fix, don't bypass.
- **No provider calls from the browser.** No API keys or app tokens in `web/` or `VITE_*` vars.
- **Abuse/cost:** keep `aiGuard` (per-IP limit `AI_REQUESTS_PER_15_MIN_PER_IP`, global `DAILY_AI_REQUEST_LIMIT`), body size limits, fixed model and token caps, moderation (`omni-moderation-latest`) on tutor input. `TRUST_PROXY=1` only behind a known proxy.
- **Prompt injection:** learner text is wrapped in `<learner_data>` tags and the system prompt says to treat it as data. Structured outputs use strict JSON schema and are validated server-side (e.g. quiz `answerIndex` range).
- **Input validation:** every route uses `src/validate.js`; images must match the data-URL regex (jpeg/png/webp) and size cap.
- **Headers:** helmet everywhere; strict CSP for the app (`script-src 'self'`, helmet's default `script-src-attr 'none'`, `connect-src 'self'`, `img-src` adds only `data:`, `blob:` and `https://i.ytimg.com` for video thumbnails); only `/sims/*` gets `'unsafe-inline'`. No `x-powered-by`. No CORS.
- **postMessage:** validate `origin` and `source` on both sides; ignore unknown methods; never `eval` message data.
- **Rendering:** React escapes text; never use `dangerouslySetInnerHTML` with AI or user content.
- **Privacy:** no analytics, no third-party scripts/fonts (YouTube thumbnails are the only cross-origin images). Photos and questions are sent only when the learner acts; tell them so in the UI.
- **Dependencies:** `npm audit --omit=dev` must report 0 for both packages; document dev-only findings.
- Repo is public: no employer or internal infrastructure details.
