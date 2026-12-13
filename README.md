# BioMate

**Ghana SHS Biology: learn, experiment, ask.** BioMate is an offline-first Progressive Web App. Learners open it in any modern phone browser and can add it to their home screen. It needs no account, and learner data stays on the device.

## What learners get

- **24 curriculum topics**, each with a summary, learning indicators, reference notes and subtopics. Works offline.
- **7 interactive labs:** Photosynthesis, Membrane Transport, Mitosis, Meiosis, Genetics, Enzyme Kinetics and Food Web. All work offline after the first visit.
- **Topic quizzes** with mastery levels and spaced review, plus XP, streaks and badges.
- **Lab reports:** save experiment trials, get an AI explanation, and print or save them as a PDF.
- **AI tutor** with Ghanaian examples and read-aloud.
- **Translation** into Twi, Fante, Ewe, Ga, Dagbani and Gurene (GhanaNLP Khaya).
- **Specimen identification** from a photo.
- **Accessibility:** three text sizes, high contrast, keyboard and screen-reader friendly structure.

AI features need internet and a configured server. When either is missing, the app says so plainly.

## Architecture

```
web/       React + TypeScript PWA (Vite, Workbox, IndexedDB)
backend/   Node/Express API — the only path to OpenAI, Khaya and YouTube; serves web/dist
docs/      Audits, architecture, ADRs, roadmap, testing, runbooks
legacy/    Original Kotlin/Compose Android prototype (frozen, reference only)
```

Provider API keys exist only in the server's environment; the browser never sees them. For details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [ADR-0006](docs/adr/0006-progressive-web-app.md).

## Quick start (development)

Requires Node 20+ (22 recommended).

```bash
# 1. backend (API on :3000)
cd backend
cp .env.example .env        # add your own keys; leave blank to run without AI
npm ci
npm start

# 2. web (dev server on :5173, proxies /v1 and /health to :3000)
cd ../web
npm ci
npm run dev
```

Production-like local run, with one origin and the service worker active:

```bash
cd web && npm run build
cd ../backend && WEB_DIST_DIR=../web/dist npm start   # open http://localhost:3000
```

## Checks

```bash
cd backend && npm test
cd web && npm run typecheck && npm run lint && npm test && npm run build
cd web && npx playwright test     # add PW_CHANNEL=msedge to use installed Edge
```

CI runs all of these on every push and pull request; see `.github/workflows/ci.yml`. To enable the local secret-scan hook:

```bash
git config core.hooksPath .githooks
```

## Deploying

See [docs/runbooks/deploy.md](docs/runbooks/deploy.md). Before going live, set an OpenAI project budget limit. Use a freshly created key; never commit keys.

## Status

MVP feature-complete and verified with automated tests. See [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) for what was verified and what wasn't, and [docs/WORKING_STATE.md](docs/WORKING_STATE.md) for the current state.
