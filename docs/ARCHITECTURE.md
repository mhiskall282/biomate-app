# BioMate — Architecture (PWA)

Updated 2026-12-13 · Decision: [ADR-0006](adr/0006-progressive-web-app.md). The Android prototype design is kept in [`legacy/ARCHITECTURE_NATIVE_TARGET.md`](legacy/ARCHITECTURE_NATIVE_TARGET.md).

## 1. System context

```mermaid
flowchart LR
  L[Learner<br/>phone browser / installed PWA] -->|HTTPS same origin| B[BioMate backend<br/>Node + Express]
  B -->|server-built requests| O[OpenAI<br/>gpt-4o-mini, moderation]
  B --> K[GhanaNLP Khaya<br/>translation]
  B --> Y[YouTube Data API<br/>safeSearch=strict]
  L -.offline.-> SW[(Service worker cache)]
  L -.-> IDB[(IndexedDB<br/>learner data)]
```

- **One origin:** the backend serves the built PWA (`web/dist`) and the API, so there's no CORS and no third-party scripts.
- **Keys stay on the server:** provider keys exist only in the server's environment. The browser never sees them and never calls providers.
- **Data stays on the device:** learner data never leaves the device. AI requests carry only the question and the context needed to answer it.

## 2. Containers

```mermaid
flowchart TB
  subgraph Browser
    UI[React pages] --> API[api/client.ts]
    UI --> Store[data/store.ts]
    Store --> DB[(IndexedDB 'biomate' v1)]
    UI --> Logic[logic/*.ts<br/>pure, unit-tested]
    UI --> Frame[iframe /sims/*.html]
    Frame -- postMessage biomate-lab --> UI
    UI -- postMessage biomate-host --> Frame
    SW[Workbox service worker] -.precache.-> UI
  end
  API -->|/v1/*, /health| Srv
  subgraph Srv[backend]
    App[app.js<br/>helmet CSP, rate limit, daily cap, JSON limits] --> R[routes/v1.js<br/>validation]
    R --> P[providers/*<br/>timeout + 1 retry]
  end
```

## 3. Frontend (`web/`)

| Concern | Choice |
|---|---|
| Framework | React 19 and TypeScript strict (`noUncheckedIndexedAccess`), Vite 6 |
| Routing | react-router 7. `App.tsx` shows `Welcome` until onboarded, then `Layout` with bottom nav (Home, Topics, Labs, Tutor, More) |
| Learner data | IndexedDB through `idb`. Stores: `progress`, `reviews`, `trials`, `specimens`, `game`. Multi-store writes, such as a quiz result updating progress, review and XP, run in **one transaction** |
| Settings | localStorage key `biomate.settings.v1`: onboarded, text size, high contrast |
| Reactivity | `store.subscribe/notify` plus `useStoreData(load)` |
| Content | `data/curriculum.ts` (24 topics), `glossary.ts` (46 terms), `labs.ts` (7 labs), all bundled and available offline |
| Labs | 5 HTML simulations in `public/sims/` plus 2 native React labs (enzyme, food web) |
| Offline | vite-plugin-pwa `generateSW`. Precaches the shell, sims, icons and the manifest. `navigateFallback` serves `index.html`, except for `/v1/`, `/sims/` and `/health`. `clientsClaim` and `skipWaiting` are on |
| Accessibility | Skip link, labelled controls, `role=meter`, visible focus, 3 text sizes, high contrast, reduced motion, 44 px targets |

### Lab bridge
The legacy labs call `BioMateInterface.*` or `Android.*`.
- `sims/bridge.js` defines those objects. Each call is forwarded only when the lab is embedded, as `parent.postMessage({source:'biomate-lab', method, args}, location.origin)`.
- `HtmlLab` in `pages/Labs.tsx` accepts a message only if `e.origin === location.origin` and `e.source === iframe.contentWindow`. It then handles `onStateChanged`, `saveTrial`, `explainTrial`, `onPrediction` and `onMitosisComplete`.
- Replies are `{source:'biomate-host', type:'trialSaved'|'aiExplanation'}`. The bridge validates them the same way.

### Route/file rule
SPA routes such as `/labs/:id` must never share a prefix with static folders. Workbox's clean-URL matching would otherwise serve `/labs/mitosis` → `labs/mitosis.html` offline. This happened, which is why the sims live under `/sims/`.

## 4. Backend (`backend/`)

| Endpoint | Purpose | Limits |
|---|---|---|
| `GET /health` | `{status, features:{ai, translate, videos}}` | none |
| `POST /v1/tutor` | Answers a question, optionally with topic, simulation state or mastery context | 2,000 chars, moderation, 500 output tokens |
| `POST /v1/quiz` | 3–10 MCQ or true/false questions, JSON-schema output, invalid items dropped | |
| `POST /v1/identify` | Identifies a specimen from a JPEG, PNG or WebP data URL | 2 MB image, 3 MB body |
| `POST /v1/translate` | English → tw, ee, gaa, fat, dag, gur | 2,000 chars |
| `GET /v1/videos?q=` | YouTube search, 6 results, strict safe search | |

Controls on every AI route:
- per-IP rate limit (`AI_REQUESTS_PER_15_MIN_PER_IP`, default 30)
- a global daily cap (`DAILY_AI_REQUEST_LIMIT`, default 2000)
- a 64 KB JSON limit (3 MB only on identify)
- request ids and JSON logs that never contain request bodies
- error contract `{error:{code,message}}` with no stack traces

A missing provider key returns `503 <feature>_not_configured`, and the PWA shows a plain-language message.

**No app token.** A token baked into a public web app is visible to anyone and adds no security. Cost and abuse are bounded instead by rate limits, the daily cap and an OpenAI project budget (D8). See ADR-0003, as amended by ADR-0006.

### CSP
- **App shell:** `default-src 'self'`, `script-src 'self'`, `script-src-attr 'none'`, `frame-ancestors 'self'`, `img-src 'self' data: blob: https://i.ytimg.com`.
- **`/sims/*`:** same, plus `'unsafe-inline'` for script and attributes. The legacy labs use inline handlers; they're same-origin and load nothing external.

## 5. Data model (IndexedDB `biomate`, version 1)

| Store | Key | Value |
|---|---|---|
| `progress` | topicId | `{topicId, bestScore, lastScore, attempts, mastery, updatedAt}` |
| `reviews` | topicId | `{topicId, dueAt, intervalDays}` |
| `trials` | auto id | `{labId, labTitle, setup, resultPercent, limitingFactor, explanation?, createdAt}` (index `createdAt`) |
| `specimens` | auto id | at most 50, oldest pruned |
| `game` | `'state'` | XP, streaks, counters, badges |

Schema changes add a new `if (oldVersion < N)` block in `db.ts` and never drop data. Tests live in `store.test.ts` and use fake-indexeddb.

## 6. Deployment

One Node process, for example on a small VM or a PaaS:
1. `web` → `npm ci && npm run build`
2. `backend` → `npm ci --omit=dev`
3. `WEB_DIST_DIR=../web/dist node src/server.js` behind HTTPS, with `TRUST_PROXY=1` when behind a proxy

See [`runbooks/deploy.md`](runbooks/deploy.md). A service worker needs HTTPS, except on localhost.

## 7. Quality gates
CI (`.github/workflows/ci.yml`) runs:
- the secret scan
- backend tests and a production `npm audit`
- web lint, unit tests, build (which includes the typecheck) and a production audit
- Playwright (Chromium) on desktop and mobile

Locally, `.githooks/pre-commit` blocks any commit whose staged changes contain credentials.
