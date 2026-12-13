# BioMate

**Ghana SHS Biology: learn, experiment, ask.** BioMate is an offline-first Progressive Web App (PWA) for Senior High School biology in Ghana. Learners open it in any modern phone browser, add it to the home screen, and keep learning without data. Schools can run their own server so that learners sign in, keep their progress on every device and use AI help within a fair daily limit. Administrators manage the accounts.

> Status (2026-12-13, v1.1): feature-complete MVP, verified with automated tests in Chromium/Edge, Firefox and WebKit. A few things need the owner before launch: OpenAI credit, the Khaya and YouTube keys, hosting, and a check on real phones. See [Verification status](#verification-status).

## Contents

- [Background](#background)
- [Features](#features)
- [Architecture](#architecture)
- [Quick start](#quick-start-development)
- [Configuration](#configuration)
- [Administration](#administration)
- [API](#api)
- [Security and privacy](#security-and-privacy)
- [Testing](#testing)
- [Deployment](#deployment)
- [Verification status](#verification-status)
- [Roadmap](#roadmap)
- [Documentation map](#documentation-map)

## Background

BioMate started as a Kotlin/Jetpack Compose Android prototype with HTML lab simulations and a thin Node proxy to OpenAI. A principal-engineering review (the "MVP transformation directive") asked for six things:

1. Reverse-engineer the prototype and record a baseline.
2. Audit the product, engineering, risks and architecture, and write decision records.
3. Set up the engineering infrastructure: agent rules, CI, a secret scan, runbooks and a definition of done.
4. Deliver the MVP in milestones (spec → build → test → review → browser check → commit).
5. Never fake functionality or verification.
6. Finish with an honest release assessment.

The audits are in [`docs/`](docs/). Key decisions:

| Decision | Why | Record |
|---|---|---|
| Rebuild as a PWA instead of a native Android app | No Android SDK, emulator or signing in the delivery environment. One codebase reaches Android, iOS and desktop browsers. Installable, offline, and verifiable with Playwright | [ADR-0006](docs/adr/0006-progressive-web-app.md) |
| Keep a small Node backend as the only path to AI providers | Keys stay on the server; cost and abuse controls | [ADR-0003](docs/adr/0003-harden-node-backend.md) |
| Add accounts, administration and server-side progress | Schools need to manage learners, back up progress and limit AI use per learner | [ADR-0007](docs/adr/0007-accounts-and-administration.md) (supersedes ADR-0004 "no accounts") |
| PostgreSQL, with embedded PGlite for development and single servers | Real SQL and transactions; zero setup for a small school | [ADR-0008](docs/adr/0008-postgresql-with-pglite.md) |
| Interactive 3D with three.js | Cells, DNA and organelles are spatial; 3D helps understanding | [ADR-0009](docs/adr/0009-three-js-3d-models.md) |

The original Android prototype is kept, frozen, in [`legacy/android-prototype/`](legacy/android-prototype/).

## Features

### For learners (no account needed, works offline)

- **24 curriculum topics**: summary, learning indicators, notes and subtopics, with search.
- **7 interactive labs**: Photosynthesis, Membrane Transport, Mitosis, Meiosis, Genetics, Enzyme Kinetics (with a live 3D enzyme) and Food Web.
- **7 interactive 3D models**: animal cell, plant cell, DNA double helix, chloroplast, mitochondrion, bacteriophage and neuron. Drag to rotate, tap a part to learn about it, with a parts list for screen readers.
- **Progress**: mastery per topic, spaced review, XP, streaks, badges and a weekly challenge.
- **Lab reports**: save trials and print or save them as a PDF.
- **Glossary**, three text sizes, high contrast, keyboard and screen-reader friendly, reduced motion respected.

### With an account (needs internet and a configured server)

- **AI tutor** with Ghanaian examples and read-aloud.
- **Topic quizzes** generated for the topic, plus AI explanations of saved lab trials.
- **Translation** into Twi, Fante, Ewe, Ga, Dagbani, Gurene and Kusaal (GhanaNLP Khaya).
- **Specimen identification** from a photo.
- **Video suggestions** for each topic (YouTube).
- **Sync and backup**: progress, reviews, trials, specimens and badges follow the learner across devices.
- **My account**: display name, password, settings saved to the account, signed-in devices with remote sign-out, data download, account deletion, privacy notice.

### For administrators

- **Roles and permissions:** create roles (account manager, support, auditor, your own) by ticking grouped permissions. Each person sees only the admin areas their role allows, and the server enforces it. Nobody can grant more than they hold ([ADR-0010](docs/adr/0010-roles-and-granular-permissions.md)).
- **Integrations:** paste, test, switch off or remove the OpenAI, Khaya and YouTube API keys in the dashboard. Keys are encrypted at rest and never shown again ([ADR-0011](docs/adr/0011-provider-keys-in-admin-dashboard.md)).
- Overview: accounts, staff, active learners, AI use today.
- Add one user, or a whole class from a pasted list, with printable one-time passwords.
- Search and filter users; rename; reset a password; unlock; disable or enable; change role; delete (typed confirmation).
- Audit log of sign-ins, lockouts, password changes and every admin action.
- Server settings: self-registration on or off, AI requests per learner per day, audit retention.
- Safety: you can't edit your own role, demote or remove yourself, or remove the last active super administrator.

When a feature can't work, the app says why: offline, not signed in, provider not configured, out of credit, or daily limit reached. It never shows fake content.

## Architecture

```mermaid
flowchart LR
  subgraph Device
    pwa[PWA<br/>React · Workbox · IndexedDB · three.js]
  end
  subgraph Server
    api[Node/Express API<br/>/v1 · sessions · roles · quotas]
    db[(PostgreSQL<br/>or PGlite)]
  end
  pwa -- same-origin HTTPS --> api
  api --> db
  api --> openai[[OpenAI]]
  api --> khaya[[Khaya]]
  api --> yt[[YouTube]]
  api --> hibp[[HIBP range API]]
```

```
web/        React 19 + TypeScript PWA (Vite 6, vite-plugin-pwa, react-router 7, idb, three)
backend/    Node/Express API, ESM. Layers: routes/v1 → services → repositories → db; providers/
docs/       Architecture, privacy, ADRs, audits, roadmap, testing, runbooks, feature specs
legacy/     Original Kotlin/Compose Android prototype (frozen, reference only)
scripts/    Secret scan (pre-commit and CI)
```

- The browser talks only to its own origin. Provider keys never leave the server.
- Backend layers: routes handle HTTP, services hold the rules, repositories hold all SQL, providers make outbound calls. The API is versioned under `/v1`.
- Learner data lives on the device (IndexedDB) and, when signed in, syncs through a deterministic merge.

Full design with diagrams (containers, layers, ER model, sync sequence, deployment): [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quick start (development)

Requires Node 20+ (22 LTS recommended). The commands below are for PowerShell on Windows; the Bash equivalents are in [CLAUDE.md](CLAUDE.md).

```powershell
cd backend
Copy-Item .env.example .env     # add your own keys; blank keys = AI features report "not switched on"
npm ci
npm run create-admin -- admin "School Admin"   # prints a one-time password; uses ./data (PGlite)
npm start                       # API on http://localhost:3000
```

In a second terminal:

```powershell
cd web
npm ci
npm run dev                     # http://localhost:5173, proxies /v1 and /health to :3000
```

For a production-like run (one origin, service worker active), build the web app and let the backend serve it:

```powershell
cd web; npm run build
cd ..\backend; $env:WEB_DIST_DIR='../web/dist'; npm start      # open http://localhost:3000
```

## Configuration

All settings are environment variables. The full annotated list is in [`backend/.env.example`](backend/.env.example).

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (recommended in production) |
| `DATA_DIR` | PGlite data directory when `DATABASE_URL` is unset (default `./data`; empty string = in memory) |
| `NODE_ENV=production` | Secure cookies; production defaults |
| `PUBLIC_ORIGIN` | The public `https://` origin, for the CSRF Origin check behind proxies |
| `TRUST_PROXY=1` | Behind exactly one reverse proxy |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | AI features (default model `gpt-6-luna`) |
| `SETTINGS_ENCRYPTION_KEY` | Encrypts API keys saved in Admin → Integrations (required in production) |
| `KHAYA_API_KEY` | Translation (GhanaNLP Khaya) |
| `YOUTUBE_API_KEY` | Video suggestions |
| `DAILY_AI_REQUEST_LIMIT` | Server-wide daily cap on AI calls |
| `PWNED_PASSWORD_CHECK` | `0` disables the breached-password check |
| `LEARNER_SESSION_*`, `ADMIN_SESSION_*` | Session idle and absolute limits |

Never commit `.env`. The pre-commit hook and CI block secrets.

## Administration

1. **First admin:** `npm run create-admin -- <username>` on the server. This needs console access, so there is no web bootstrap to attack. For containers and CI, `BOOTSTRAP_ADMIN_USERNAME`/`BOOTSTRAP_ADMIN_PASSWORD` creates one admin, only while none exists, and forces a password change.
2. **Sign in** at `/sign-in`. Temporary passwords must be replaced: at least 15 characters, and not a known breached password.
3. **Add learners:** Admin → Users → Add a class. Paste `username, Display Name` lines and print the one-time password slips.
4. **Add API keys:** Admin → Integrations. Paste each key, **Test this key**, **Save key**. Step by step: [docs/guides/admin/integrations.md](docs/guides/admin/integrations.md).
5. **Staff:** Admin → Roles & permissions to review or create roles, then give staff their roles under Users.
6. **Day to day:** reset forgotten passwords, unlock, disable leavers, read the audit log, adjust Settings.

Guides for every audience: [docs/README.md](docs/README.md). Administrators: [docs/guides/admin/](docs/guides/admin/README.md). Operators: [docs/runbooks/administration.md](docs/runbooks/administration.md).

## API

Versioned under `/v1`. Errors always look like `{"error":{"code":"…","message":"…"}}`.

| Area | Endpoints |
|---|---|
| System | `GET /health`, `GET /v1/system/status` |
| Auth | `POST /v1/auth/login`, `POST /v1/auth/logout`, `POST /v1/auth/register`, `GET /v1/auth/session` |
| Me | `GET`/`PATCH /v1/me`, `POST /v1/me/password`, `GET /v1/me/sessions`, `DELETE /v1/me/sessions/:id`, `GET /v1/me/export`, `POST /v1/me/delete`, `PUT /v1/me/learning-state` |
| Admin (per-permission) | `/v1/admin/stats`, `/users` (list, create), `/users/bulk`, `/users/:id` (get, update, delete), `/users/:id/reset-password`, `/users/:id/unlock`, `/permissions`, `/roles` (CRUD), `/integrations` (list, update, remove key, test), `/audit`, `/settings` |
| AI | `POST /v1/tutor`, `/v1/quiz`, `/v1/identify`, `/v1/translate`; `GET /v1/videos` |

Full reference with permissions and status codes: [docs/developers/api-reference.md](docs/developers/api-reference.md).

## Security and privacy

- **Passwords:** scrypt; 15+ characters; breached-password check (k-anonymity); temporary passphrases are changed at first sign-in.
- **Sessions:** HttpOnly SameSite cookie holding a random token (only its hash is stored). Learner sessions last 7 days idle; admin sessions 30 minutes idle and 8 hours at most.
- **Attack protection:** account lockout and IP rate limits; CSRF defence (SameSite, Fetch Metadata, Origin check); a permission check on every admin route, with escalation-safe role management.
- **API keys:** server-side only; keys saved in the dashboard are encrypted with AES-256-GCM and never returned by the API.
- **Browser hardening:** strict Content Security Policy; no third-party scripts, fonts or analytics.
- **AI cost control:** fixed model and token caps, moderation, per-learner and server-wide daily limits.
- **Data minimisation:** no email, phone, date of birth or location. Tutor questions, photos and translations are never stored.
- **Your data:** learners can download or delete their data in the app; sign-out wipes shared phones.
- **Retention:** an automatic purge removes old sessions, audit entries and usage counts.

Written for Ghana's Data Protection Act, 2012 (Act 843) and learners who are minors: [docs/PRIVACY.md](docs/PRIVACY.md). Have the school's data protection lead review it before launch.

## Testing

```powershell
cd backend; npm test                                        # 85 API and unit tests, in-memory PostgreSQL (PGlite)
cd web; npm run typecheck; npm run lint; npm test; npm run build   # strict TS, ESLint, 43 unit tests, production build
cd web; $env:PW_CHANNEL='msedge'; npx playwright test       # journeys + axe accessibility, desktop and mobile
cd web; $env:PW_ALL_BROWSERS='1'; npx playwright test --project=firefox --project=webkit-iphone   # cross-browser
```

CI (`.github/workflows/ci.yml`) runs on every push and pull request:
- the secret scan
- backend tests on PGlite and on a real PostgreSQL 17 service
- the web checks
- Playwright on Chromium (desktop and mobile)
- `npm audit`

Enable the local secret-scan hook once per clone: `git config core.hooksPath .githooks`.

Strategy: [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md). Recorded results: [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

## Deployment

One Node process serves the API and the built PWA behind an HTTPS reverse proxy, with PostgreSQL. [docs/runbooks/deploy.md](docs/runbooks/deploy.md) covers:
- a systemd unit with hardening
- the environment variables
- creating the first admin
- smoke tests and updates

Also see [backup-restore.md](docs/runbooks/backup-restore.md), [rollback.md](docs/runbooks/rollback.md) and [key-rotation.md](docs/runbooks/key-rotation.md). Before going live, set an OpenAI project budget and use a fresh production key.

## Verification status

| Area | Status |
|---|---|
| Learning, labs, 3D, offline, progress | ✅ Automated (Playwright and unit tests) on Chromium/Edge, Firefox and WebKit |
| Accounts, admin, sync, privacy controls | ✅ Automated backend and end-to-end tests; checked by hand in a browser |
| Accessibility | ✅ axe: no serious or critical violations. ⚠️ Not yet tested with a screen reader (TalkBack, VoiceOver) |
| OpenAI | ⚠️ Live call reaches OpenAI and the key is valid, but the account has **no credit**, so answers are untested. The app reports "out of credit" honestly |
| Khaya translation, YouTube videos | ⚠️ Built to the providers' current contracts and tested against stubs; untested live (no keys yet) |
| PostgreSQL (`pg` driver) | ⚠️ Covered by the CI `backend-postgres` job; development used PGlite |
| Real phones (install, camera, low-end performance) | ❌ Not checked; recommended before launch |

Software is never bug-free. This table lists what has been checked and how.

## Roadmap

Done: discovery and audits, PWA foundation, core learning, hardened backend, accounts and administration, privacy controls, 3D.

Next:
- owner actions (credit, keys, hosting)
- a real-device check
- a teacher view of class progress
- password reset by email (needs a privacy decision)
- curriculum-grounded AI answers
- Heart and Ecosystem labs

Details: [docs/MVP_ROADMAP.md](docs/MVP_ROADMAP.md), [docs/WORKING_STATE.md](docs/WORKING_STATE.md), [docs/RISK_REGISTER.md](docs/RISK_REGISTER.md).

## Documentation map

| Document | Contents |
|---|---|
| [docs/README.md](docs/README.md) | **Start here:** docs by audience (learners, administrators, operators, contributors) |
| [docs/guides/](docs/guides/) | Learner guide; administrator guides (users, roles, integrations, settings) |
| [docs/developers/](docs/developers/) | Maintainer's guide and API reference |
| [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Open-source contribution, vulnerability reporting, conduct |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design and diagrams |
| [docs/PRIVACY.md](docs/PRIVACY.md) | Data inventory, Act 843, rights, retention, breach response |
| [docs/adr/](docs/adr/README.md) | Architecture decision records |
| [docs/features/](docs/features/) | Feature specs and acceptance criteria |
| [docs/runbooks/](docs/runbooks/) | Deploy, administration, backup and restore, rollback, key rotation |
| [docs/DEFINITION_OF_DONE.md](docs/DEFINITION_OF_DONE.md) | Quality bar for every change |
| [PRODUCT_AUDIT.md](docs/PRODUCT_AUDIT.md), [ENGINEERING_AUDIT.md](docs/ENGINEERING_AUDIT.md) | Discovery audits of the original prototype |
| [CLAUDE.md](CLAUDE.md), [`.claude/`](.claude/) | Rules, agents and skills for AI-assisted engineering |
