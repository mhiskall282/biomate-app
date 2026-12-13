# BioMate — Architecture

Updated 2026-12-13 for v1.1 (PWA + accounts). Decisions: [ADR index](adr/README.md). The previous native-app design is kept for history in [legacy/ARCHITECTURE_NATIVE_TARGET.md](legacy/ARCHITECTURE_NATIVE_TARGET.md).

## 1. System context

```mermaid
flowchart LR
  learner([Learner<br/>phone browser / installed PWA])
  admin([School administrator])
  operator([Server operator])
  subgraph BioMate
    pwa[PWA<br/>React + Workbox]
    api[BioMate API<br/>Node / Express]
    db[(PostgreSQL<br/>or embedded PGlite)]
  end
  openai[[OpenAI API]]
  khaya[[Khaya API<br/>GhanaNLP]]
  yt[[YouTube Data API]]
  hibp[[Have I Been Pwned<br/>range API]]

  learner --> pwa
  admin --> pwa
  operator -- create-admin CLI, env, backups --> api
  pwa -- same origin /v1/* --> api
  api --> db
  api -- chat, moderation --> openai
  api -- translate --> khaya
  api -- search --> yt
  api -- 5-char SHA-1 prefix --> hibp
```

- The browser talks to one origin only. All provider traffic goes through the API; the browser never holds a key (ADR-0002, ADR-0006).
- Learning works offline without an account. Accounts add backup and sync, AI access and administration (ADR-0007).

## 2. Containers

| Container | Tech | Responsibility |
|---|---|---|
| `web/` PWA | React 19, TypeScript strict, Vite 6, vite-plugin-pwa (Workbox), react-router 7, idb, three.js | UI, offline curriculum/labs/3D, IndexedDB learner data, sync client, account and admin screens |
| `backend/` API | Node ≥ 20, Express 4 (ESM), helmet, express-rate-limit, cookie-parser | `/v1` REST API, sessions, authorisation, provider adapters, serves `web/dist` |
| Database | PostgreSQL 15+ via `pg` when `DATABASE_URL` is set; otherwise PGlite (Postgres compiled to WASM) in `DATA_DIR` | Accounts, sessions, synced learning state, audit log, settings, AI usage (ADR-0008) |

## 3. Backend layers (separation of concerns)

```mermaid
flowchart TB
  subgraph http[HTTP layer — src/http, src/routes/v1]
    mw[middleware.js<br/>loadSession · csrfGuard · requireUser · requireStaff · requirePermission · requirePasswordCurrent · aiQuota]
    r1[routes/v1/index.js<br/>system/status · mounts routers · 404]
    r2[routes/v1/accounts.js<br/>/auth · /me · /admin]
    r3[routes/v1/ai.js<br/>/tutor · /quiz · /identify · /translate · /videos]
  end
  subgraph svc[Services — business rules, src/services]
    auth[auth.js<br/>login, lockout, sessions, register, password change]
    acc[accounts.js<br/>admin CRUD, bulk import, privacy export/erasure, sync]
    sync[sync.js<br/>validate + deterministic merge (pure)]
    pw[passwords.js<br/>scrypt, policy, HIBP, passphrases]
    mnt[maintenance.js<br/>retention purge]
    perm[permissions.js + roles.js<br/>permission catalogue, roles, escalation rules]
    integ[integrations.js<br/>encrypted dashboard keys, hot reload, test connection]
  end
  subgraph repo[Repositories — SQL only, src/repositories]
    users[users.js]
    sess[sessions.js]
    misc[misc.js<br/>audit · settings · learning · aiUsage]
    roles[roles.js<br/>roles · integrations]
  end
  prov[Providers — src/providers<br/>openai.js · khaya.js · youtube.js · http.js · verify.js]
  box[security/secretBox.js<br/>AES-256-GCM]
  dbl[src/db<br/>adapter (pg | PGlite) + migrations]

  mw --> svc
  r2 --> svc
  r3 --> prov
  integ --> prov
  integ --> box
  svc --> repo
  repo --> dbl
```

Rules: routes parse and shape HTTP only; services hold every rule (who may do what, validation, invariants such as "never remove the last active admin"); repositories contain all SQL (parameterised, no string-built values); providers are the only code that talks to third parties. `createApp({ config, providers, db })` wires everything, so tests inject an in-memory database and stub providers.

### API versioning

All endpoints live under `/v1` (`API_VERSION` 1.1.0 reported by `GET /v1/system/status`). Additive changes stay in v1; a breaking change gets a new `/v2` router mounted beside v1 until clients move. Errors always use `{ "error": { "code", "message", "details?" } }`.

### Endpoints

| Area | Endpoint | Who |
|---|---|---|
| System | `GET /health` (liveness + DB readiness) · `GET /v1/system/status` | anyone |
| Auth | `POST /v1/auth/login` · `POST /v1/auth/logout` · `POST /v1/auth/register` (only if an admin allows it) · `GET /v1/auth/session` (200, `user` or `null`) | anyone |
| Me | `GET/PATCH /v1/me` · `POST /v1/me/password` · `GET /v1/me/sessions` · `DELETE /v1/me/sessions/:id` · `GET /v1/me/export` · `POST /v1/me/delete` · `PUT /v1/me/learning-state` | signed in |
| Admin | `GET /v1/admin/stats` · `GET/POST /v1/admin/users` · `POST /v1/admin/users/bulk` · `GET/PATCH/DELETE /v1/admin/users/:id` · `POST …/:id/reset-password` · `POST …/:id/unlock` · `GET /v1/admin/audit` · `GET/PATCH /v1/admin/settings` | staff, per permission (see [API reference](developers/api-reference.md)) |
| AI | `POST /v1/tutor` · `POST /v1/quiz` · `POST /v1/identify` · `POST /v1/translate` | signed in, per-user quota |
| Videos | `GET /v1/videos?q=` (cached 24 h) | anyone, IP-limited |

Until a temporary password is replaced (`mustChangePassword`), only `/v1/me/password`, `/v1/auth/*` and `GET /v1/me` work (`403 password_change_required`).

## 4. Security design

| Concern | Control |
|---|---|
| Password storage | scrypt N=2^17, r=8, p=1, 16-byte salt, 64-byte key (OWASP Password Storage); constant-time compare |
| Password policy | 15–128 code points, blocklist, must not contain the username, optional HIBP k-anonymity check (NIST SP 800-63B-4); no composition rules or forced rotation |
| Temporary passwords | 4 random words + 2 digits from a CSPRNG, shown once, must be changed at first sign-in |
| Sessions | 256-bit random token in an HttpOnly, SameSite=Lax cookie (`__Host-` prefix and Secure over HTTPS); only SHA-256 stored; learners 7 d idle / 30 d max, admins 30 min idle / 8 h max; revoked on password change, reset, disable or role change |
| Brute force | 5 failures lock the account for 15 min; auth IP rate limit; dummy hash for unknown users (no username enumeration by timing or message) |
| CSRF | SameSite cookies + Fetch Metadata (`Sec-Fetch-Site`) + `Origin` check (or `PUBLIC_ORIGIN`) + JSON-only bodies on `/v1` |
| Authorisation | Roles with granular permissions (ADR-0010): `requirePermission(...)` on every admin route; services enforce escalation rules (grant only what you hold, never your own role, `canManage` subset check, only super admins manage super admins, last-super-admin protection). Permissions are read live on every request |
| Provider keys | Environment variables or the admin dashboard (ADR-0011): AES-256-GCM with `SETTINGS_ENCRYPTION_KEY`, provider name as AAD, only the last 4 characters ever returned; changes and tests audited without key material |
| Cost / abuse | per-user daily AI quota (admin setting) + persistent global daily cap (`ai_usage`), per-IP limits, fixed model and token caps, moderation of tutor input and output, refund when a provider is unconfigured or out of credit |
| Headers | helmet; strict CSP (`script-src 'self'`); only `/sims/*` may run inline script; `upgrade-insecure-requests` only when served over HTTPS (Safari would otherwise break plain-HTTP LAN servers) |
| Secrets | server environment only; `.env*` git-ignored; blocking secret scan in pre-commit and CI |
| Audit | sign-ins, lockouts, password changes and every admin action recorded; anonymised when an account is deleted; retention purge |

## 5. Data

### Server (PostgreSQL schema, `backend/src/db/migrations/001_accounts.sql`, `002_roles_and_integrations.sql`)

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o| learning_state : syncs
  users ||--o{ ai_usage : counts
  users ||--o{ audit_log : "actor/target (SET NULL)"
  roles ||--o{ users : "role (FK)"
  users {
    uuid id PK
    text username UK
    text display_name
    text role FK "roles.id"
    text status "active | disabled"
    text password_hash
    bool must_change_password
    int failed_logins
    timestamptz locked_until
    timestamptz consent_at
    bool guardian_consent
    jsonb settings
  }
  sessions {
    text id_hash PK
    uuid user_id FK
    timestamptz last_seen_at
    timestamptz expires_at
  }
  learning_state {
    uuid user_id PK
    jsonb state
  }
  audit_log {
    bigint id PK
    text action
    text actor_username
    text target_username
    jsonb details
  }
  ai_usage {
    uuid user_id PK
    date day PK
    int count
  }
  app_settings {
    text key PK
    jsonb value
  }
  roles {
    text id PK
    text name UK
    text description
    jsonb permissions
    bool system "admin, learner"
  }
  integrations {
    text provider PK "openai | khaya | youtube"
    text secret_ciphertext "v1:iv:tag:ct"
    text secret_last4
    bool enabled
    jsonb options
    text updated_by
  }
```

Migrations run at start-up in order, each in a transaction, recorded in `schema_migrations`. Never edit an applied migration; add `002_…sql`.

### Device (IndexedDB `biomate`, version 2)

| Store | Key | Notes |
|---|---|---|
| `progress` | `topicId` | mastery per topic |
| `reviews` | `topicId` | spaced review schedule, `updatedAt` for merging |
| `trials` | auto `id` | saved lab results, `uid` for sync (v2) |
| `specimens` | auto `id` | identifications, capped at 50, `uid` (v2) |
| `game` | `'state'` | XP, streak, badges |
| `meta` | `'tombstones'` | uids deleted on this device (v2) |

The v1→v2 upgrade adds `uid` to existing records and creates `meta`. It keeps all data (unit-tested).

### Sync

```mermaid
sequenceDiagram
  participant D as Device (IndexedDB)
  participant A as API
  participant P as PostgreSQL
  D->>A: PUT /v1/me/learning-state {state}
  A->>A: validateState (sizes, types, ids)
  A->>P: BEGIN; SELECT … FOR UPDATE
  A->>A: mergeStates(stored, incoming)
  A->>P: UPSERT merged; COMMIT
  A-->>D: {state: merged}
  D->>D: importLearningState (one transaction)
```

`mergeStates` is pure, commutative and idempotent (unit-tested): latest study wins per topic, attempts = max, trials/specimens union by `uid` minus tombstones, counters = max, badges keep the earliest unlock. Sync runs at sign-in, when the app returns to the foreground, after local changes (4 s debounce) and on demand. Signing out pushes a final sync, ends the session and wipes the device.

## 6. Frontend

```
pages/ → components/ → auth.tsx · settings.tsx · data/store.ts · api/client.ts → logic/ (pure)
                                                             three/ (3D engine, lazy-loaded)
```

- `api/client.ts` is the only module that calls the backend (`credentials: 'same-origin'`). A 401 signs the user out of the UI everywhere.
- `auth.tsx` keeps the session state, caches the non-secret profile for offline display (`biomate.account.v1`), runs sync, and applies account settings.
- AI features show a sign-in notice to guests and disable their controls. Topics, labs, 3D models, progress and the glossary stay available without an account.
- 3D (ADR-0009): three.js models of cells, DNA, organelles, a virus and a neuron, plus the live 3D enzyme in the Enzyme lab. Lazy-loaded chunk, precached for offline, paused when hidden, reduced-motion aware, with a parts list as the accessible equivalent.
- Labs: the 5 HTML simulations in `public/sims/` talk to the app only through `bridge.js` postMessage (origin and source validated both ways).

## 7. Deployment

```mermaid
flowchart LR
  user((Browser)) -- HTTPS --> proxy[Reverse proxy<br/>Caddy / nginx / host TLS]
  proxy -- http://127.0.0.1:3000 --> node[node backend/src/server.js<br/>systemd service]
  node --> pg[(PostgreSQL<br/>DATABASE_URL)]
  node -. or .-> pglite[(PGlite files<br/>DATA_DIR)]
```

One Node process serves the API and the built PWA. Production: `NODE_ENV=production` (forces Secure cookies), `TRUST_PROXY=1` behind exactly one proxy, `PUBLIC_ORIGIN` set, Node port not publicly reachable. See [runbooks/deploy.md](runbooks/deploy.md), [runbooks/administration.md](runbooks/administration.md), [runbooks/backup-restore.md](runbooks/backup-restore.md).

## 8. Quality gates

| Gate | Where |
|---|---|
| Backend unit + API tests (node:test + supertest, in-memory PGlite) | `backend/test`, CI `backend` |
| Same tests on real PostgreSQL 17 | CI `backend-postgres` |
| Web typecheck, lint, vitest | CI `web` |
| Playwright journeys desktop + mobile (Chromium), axe accessibility scan | CI `web` |
| Firefox + WebKit (`PW_ALL_BROWSERS=1`) | run locally before releases |
| Secret scan | pre-commit hook + CI |
| `npm audit --omit=dev` | CI |
