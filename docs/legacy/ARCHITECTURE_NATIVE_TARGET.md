> **Superseded** by ADR-0006 (PWA). Kept for history; see `docs/ARCHITECTURE.md` for the current design.

# BioMate — Target Architecture (MVP)

Status: **Proposed** (2026-12-13), pending owner approval of the decisions in `MVP_ROADMAP.md` § Decisions. Prototype architecture is preserved in `docs/legacy/ARCHITECTURE_PROTOTYPE.md`.

## 1. Overview
BioMate stays a **native Android app, offline-first, with a small stateless backend** that is the only component allowed to talk to paid AI providers. Nothing is rewritten that already has a sound shape; the changes are about trust boundaries, reachability, data integrity and verification.

Guiding rules: local-first learner data · no provider secrets on devices · server builds every provider request · every feature verifiable by an automated test.

## 2. Technology choices
| Concern | Choice | Why (see ADRs) |
|---|---|---|
| Client | Kotlin + Jetpack Compose + Material 3 (existing) | Already built; rewrite has no measurable benefit (ADR-0001) |
| DI | Manual `AppContainer` (existing) | 13 dependencies; Hilt adds build complexity without benefit at this size |
| Local data | Room with exported schema and real migrations | Learner progress must survive upgrades (ADR-0005) |
| Labs | HTML/JS assets in WebView + Compose labs; all assets bundled locally | Must work offline; no CDNs |
| Backend | Node 20 LTS + Express (existing), hardened, stateless | Smallest change from the working prototype; ADR-0003 |
| AI | OpenAI chat + vision via backend, fixed model server-side | ADR-0002 |
| Translation | Khaya (GhanaNLP) via backend | Key stays server-side |
| CI | GitHub Actions | Repo is on GitHub; independent build machine |

## 3. Application boundaries
```mermaid
flowchart LR
  subgraph Device["Android device (untrusted)"]
    UI[Compose UI + WebView labs] --> VM[ViewModels]
    VM --> REPO[Repositories]
    REPO --> DB[(Room: progress, trials,<br/>lessons, cache, queue)]
    REPO --> API[BackendClient<br/>Retrofit + auth interceptor]
  end
  API -- HTTPS JSON --> BE
  subgraph Server["BioMate backend (trusted)"]
    BE[Express API<br/>validate · rate-limit · build request] --> OAI[OpenAI]
    BE --> KH[Khaya / GhanaNLP]
    BE --> YT[YouTube Data API]
  end
```
- The device holds **no provider keys**. It holds an app identifier token used only for abuse friction (not authentication).
- The backend holds all provider secrets in host environment variables and **never forwards a client-supplied body to a provider**.

## 4. Frontend architecture
- Layers: `ui/screens` (stateless composables + screen-level state hoisting) → `viewmodel` (UI state as immutable data class in `StateFlow` or `mutableStateOf` with private setters) → `data/repository`.
- Business rules (mastery, review scheduling, XP, quiz grading) live in **pure Kotlin classes** with no Android imports, so they are JVM-unit-tested. One grading implementation shared by all quiz screens.
- Navigation: single `NavHost`; every route reachable; no `{}` handlers. MVP tabs: Home · Topics · Labs · Tutor · Settings.
- WebView labs: load only `file:///android_asset/`; block other navigation; host→JS messages via `evaluateJavascript` with JSON-encoded payloads; JS→host via one typed bridge per lab.
- Every async screen renders: loading · content · empty · error (human message + retry) · offline.

## 5. Backend architecture
```
backend/
  src/app.js          express app factory (testable, no listen)
  src/server.js       listen + config validation
  src/config.js       required env vars, fail fast
  src/routes/*.js     tutor, quiz, identify, translate, videos, health
  src/providers/*.js  openai.js, khaya.js, youtube.js (only place with fetch)
  src/validate.js     schema checks, size limits
  test/*.test.js      node:test + supertest, providers stubbed
```
Middleware order: `helmet` → body limit (64 KB; 2 MB on `/v1/identify`) → request id → app-token check → rate limit (per IP + per install id) → route validation → handler → error handler (stable `{error:{code,message}}`, no stack traces).

## 6. Data architecture
- Room DB `biomate.db`, schema exported to `app/schemas/`, migrations from v3 onward, `fallbackToDestructiveMigration` removed.
- Writes that read-modify-write (mastery, XP, streak) run in `@Transaction` or as single atomic `UPDATE` statements.
- Offline queue: unique key per request, `attempts` + `lastError` columns, max 5 attempts, single-flight flush guarded by a `Mutex`.
- Retention: history/usage events pruned to the latest N (e.g. 500) rows.
- Backend is **stateless** in the MVP (no database). Classroom features that need shared state are deferred until accounts exist.

## 7. Authentication & authorization
- MVP: **no user accounts.** Learner data never leaves the device except question text sent for AI answers.
- Role (learner / teacher) is a persisted preference, presented honestly as "Choose your role", not "Login".
- Backend access: `X-BioMate-App-Token` (required env var, no default) + per-install UUID header for rate limiting. This is abuse friction, not identity; spend is bounded by rate limits and an OpenAI project budget.
- When classroom features return: real accounts (e.g. OAuth/OIDC), server-side authorization per class, privacy review.

```mermaid
sequenceDiagram
  participant App
  participant BE as Backend
  participant OAI as OpenAI
  App->>BE: POST /v1/tutor {question, topicId, language} + X-BioMate-App-Token + X-Install-Id
  BE->>BE: token ok? rate limit ok? body valid & ≤ limits?
  alt invalid
    BE-->>App: 400/401/429 {error:{code,message}}
  else valid
    BE->>OAI: chat.completions (server-chosen model, max_tokens cap, system prompt)
    OAI-->>BE: answer
    BE-->>App: 200 {answer}
  end
```

## 8. API contract (v1)
| Method & path | Request | Response |
|---|---|---|
| `GET /health` | — | `{status:"ok"}` |
| `POST /v1/tutor` | `{question ≤2000 chars, topicId?, context? ≤4000, language?}` | `{answer}` |
| `POST /v1/quiz` | `{topicId, topicTitle, count 3–10}` | `{questions:[{type,prompt,options?,answer}]}` |
| `POST /v1/identify` | `{imageBase64 jpeg ≤1.5 MB}` | `{commonName, scientificName, confidence, …}` |
| `POST /v1/translate` | `{text ≤2000, language: tw|ee|gaa|dag|…}` | `{text}` |
| `GET /v1/videos?q=` | q ≤100 chars | `{items:[{videoId,title,thumbnail}]}` |
Errors: `{error:{code: "bad_request"|"unauthorized"|"rate_limited"|"upstream_unavailable"|"internal", message}}`.

## 9. Integration boundaries
Each provider lives behind one module (`providers/*.js`) with timeout (20 s), one retry on 5xx/network, and mapping of provider errors to `upstream_unavailable`. Tests stub these modules.

## 10. Error handling
- Client: repositories return sealed `Result` types; ViewModels map them to user-facing messages from string resources; `CancellationException` always rethrown.
- Backend: central error middleware; logs include request id, never request bodies or secrets.

## 11. Observability
- Backend: structured JSON logs (method, path, status, latency, request id, upstream latency). Host-level metrics. No PII.
- Client: local usage events (existing `usage_events`) only; no third-party analytics in MVP.

## 12. Security controls
Secrets only in host env; required at startup · no keys in APK · HTTPS only (no cleartext) · R8 minification for release · debug logging without headers (`redactHeader`) · WebView navigation allow-list · Android backup limited · input validation + size limits server-side · rate limiting · helmet headers · dependency audit in CI · secret scanning before push.

## 13. Deployment architecture
- Backend: any Node host (e.g. Render/Railway/Fly) from `backend/` with env vars `OPENAI_API_KEY`, `BIOMATE_APP_TOKEN`, optional `KHAYA_API_KEY`, `YOUTUBE_API_KEY`. Health check `/health`.
- Android: debug APK from CI artifacts; release AAB signed locally with a keystore that never enters the repo.
- Runbooks in `docs/runbooks/`.

## 14. Scalability
Stateless backend scales horizontally; rate-limit state per instance is acceptable for MVP (documented limitation). The device does the heavy lifting (labs, storage). Cost is the real scaling constraint — bounded by caps.

## 15. Trade-offs
| Decision | Gain | Cost |
|---|---|---|
| Keep Node backend (vs Spring Boot) | Smallest change, tiny footprint | Second language in the repo; John's primary stack is Java |
| No accounts in MVP | Ships sooner, no PII on server | No cross-device sync; classroom deferred |
| App token not identity | Simple | Extractable; relies on rate limits + budget caps |
| Manual DI | Simple build | Manual wiring as app grows |
| WebView labs kept | Reuses 4.8k lines of working labs | Two UI technologies |
