# BioMate Architecture

This renders as a diagram automatically on GitHub (Mermaid). If you're
reading this somewhere that doesn't render Mermaid, the prose below the
diagram describes the same thing.

```mermaid
flowchart TB
    subgraph Clients["Client apps (share one backend)"]
        direction LR
        Android["Android app<br/>(Kotlin + Jetpack Compose)<br/>-- fully built, 51+ files"]
        iOS["iOS app<br/>(SwiftUI)<br/>-- starter scaffold: Home, Simulate, Translate"]
    end

    subgraph AndroidInternal["Android internal layers"]
        direction TB
        UI["UI layer<br/>Compose screens"]
        VM["ViewModel layer<br/>ChatViewModel, HomeViewModel, etc."]
        Repo["Repository layer<br/>SimulationRepository, LearningRepository,<br/>GamificationRepository, WorkspaceRepository, etc."]
        Room[("Room database<br/>14 tables: lessons, translations,<br/>student_progress, gamification_state, etc.")]
        UI --> VM --> Repo
        Repo --> Room
    end

    Android -.contains.-> AndroidInternal

    Switch{"USE_BACKEND_PROXY<br/>(local.properties)"}
    Repo --> Switch

    OpenAIDirect["OpenAI API<br/>(direct -- key in app,<br/>fast to test, extractable from APK)"]
    Backend["Your deployed backend<br/>(backend-example/server.js,<br/>Node/Express)"]
    OpenAIViaBackend["OpenAI API<br/>(key lives only on your server)"]

    Switch -->|"false (default)"| OpenAIDirect
    Switch -->|"true"| Backend --> OpenAIViaBackend
    iOS --> Backend

    Repo --> Khaya["Khaya AI (GhanaNLP)<br/>translation -- direct only, not proxied yet"]
    Repo --> YouTube["YouTube Data API v3<br/>related videos -- direct only, not proxied yet"]
```

## What each piece is

- **Android app**: the full, working app -- Home dashboard, Simulate
  (culturally responsive AI lessons + adaptive learning + spaced
  repetition), Translate, Workspace, Settings, plus Simulations
  (Photosynthesis/Mitosis/Genetics/Enzyme Kinetics), Identify (photo
  specimen ID), Classrooms, and Trials, all reachable from Home.
- **iOS app**: a genuine SwiftUI starting point (`ios/` folder) covering
  the three most central screens and the same backend networking
  pattern -- **not** a full port. See `ios/README.md` for exactly what's
  there and what isn't.
- **Repository layer**: the only place that talks to Room or the
  network. ViewModels never call either directly -- this is what makes
  the adaptive-learning, offline-caching, and gamification logic
  testable independent of Compose/Android, and what an iOS client can
  mirror without needing to understand Android specifics.
- **USE_BACKEND_PROXY switch**: one boolean in `local.properties`
  (Android) that changes nothing about app behavior except where the
  OpenAI request goes -- see `NetworkModule.kt`. Off by default (direct
  to OpenAI, matches every build before this one). On, once you've
  deployed `backend-example/server.js` somewhere (see `SETUP.md`), your
  real OpenAI key lives only on that server, never in a shipped app.
- **Khaya AI / YouTube**: still called directly from the app in both
  modes today. The backend-proxy pattern would extend to these
  identically if you want every third-party key off the device -- see
  the comment in `backend-example/server.js`.

## Why a Room database per client instead of a shared one

Each **installed app** (one Android phone, one iOS phone) has its own
local Room/CoreData-equivalent database -- adaptive learning, XP,
streaks, and saved lessons are per-device, not synced across a
teacher's and a student's phones. That's a deliberate, disclosed scope
limit (see the README's "Security & scaling" section) -- real
multi-device sync needs accounts and a backend data store, which is a
larger project than a proxy for API calls.
