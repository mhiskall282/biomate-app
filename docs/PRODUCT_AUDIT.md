# BioMate — Product Audit

Date: 2026-12-13 · Baseline commit: `a7c4451` · Method: static reverse engineering of every source file, backend probing, Playwright run of the 5 HTML labs. The Android app itself could **not** be run (no Android SDK or emulator on the audit machine; see `ENGINEERING_AUDIT.md` E-01).

Legend: **[F]** fact observed in the repo · **[A]** assumption that needs owner confirmation.

## 1. Product overview
BioMate is a native Android app (Kotlin, Jetpack Compose) for learning senior-high-school biology with Ghana-specific examples. It combines a curriculum topic catalogue, interactive simulation labs, an AI tutor, quizzes with mastery tracking, local-language translation and a teacher "classroom" mode. [F: `README.md`, `Curriculum.kt`, `AppNavigation.kt`]

## 2. Target users
| User | Evidence | Status |
|---|---|---|
| Ghana SHS biology learners | Curriculum = Ghana SHS Biology, 24 topics (`Curriculum.kt`) | [F] |
| Teachers / facilitators | "Facilitator Login", `ClassroomScreen` | [F] exists; [A] how important for MVP |
| Learners who prefer Twi/Ewe/Ga/Dagbani/etc. | Khaya translation, TTS | [F] |
| Low-connectivity users | Offline glossary, request queue, local labs | [F] partially works |

## 3. Problem being solved [A — inferred from docs]
Biology concepts are abstract and taught with few lab resources and foreign examples. BioMate offers hands-on virtual labs, explanations grounded in local context, and help in local languages, on a phone, including with patchy internet.

## 4. Core value proposition [A]
"A curriculum-aligned biology lab and tutor in your pocket that works on a cheap phone, in your language, even offline."
The parts that deliver this, in order of value: (1) curriculum topics, (2) offline interactive labs, (3) AI tutor grounded in the curriculum, (4) quizzes + mastery/review, (5) translation.

## 5. Existing user journeys (as coded)
1. **Launch → role choice → Home.** Splash 1.5 s → `AuthScreen` with "Learner Login"/"Facilitator Login" buttons. No credentials; choice is in memory only and lost on restart. [F]
2. **Study a topic.** Topics tab → topic detail (summary, subtopics, related YouTube videos, AI panel, "Open Lab" for 4 topics). [F] Subtopic cards show the same generic sentence. [F]
3. **Run a lab.** Lab tab → 7 labs routed (Transport, Food Web, Genetics, Enzyme, Photosynthesis, Mitosis, Meiosis) + "Human Heart: coming soon" + "DNA Replication" that opens Genetics. [F]
4. **Ask the AI tutor.** AI tab → free-text question → OpenAI. [F]
5. **Save a trial / export PDF.** Enzyme & Photosynthesis save trials, but the "My Trials" list is unreachable (`onOpenTrials = {}`). [F]
6. **Identify a specimen** (camera → OpenAI vision). [F]
7. **Translate text** to Ghanaian languages + read aloud. [F]
8. **Teacher classroom.** Polls a backend every 5 s; learner "joins" with a fake ID. Does not work with default build settings (cleartext HTTP blocked, backend in-memory). [F]

## 6. Functional inventory
| Feature | Status | Evidence |
|---|---|---|
| Curriculum catalogue (24 topics, 5 sections) | Implemented, content thin | `Curriculum.kt`; only 8 topics have reference notes |
| Transport lab | Works online; **breaks offline** (chart & sim) | Playwright: `Chart is not defined` offline |
| Photosynthesis lab | Works; **"Compare 20% vs 80%" button throws** | Playwright: `compareExperiment is not defined` |
| Genetics, Mitosis, Meiosis labs | Work in browser, no console errors online/offline | Playwright run |
| Enzyme, Food Web labs (Compose) | Implemented, unverified at runtime; Food Web "hawk" slider has no effect | `FoodWebSimScreen.kt:30-33` |
| Human Heart, Ecosystem Builder | Missing ("coming soon") | `SimulationsScreen.kt` |
| AI tutor / topic AI / lab AI panel | Implemented; **fails in shipped config** (no key → HTTP 401) | Last APK's `BuildConfig` keys empty |
| Quizzes + mastery + spaced review | Implemented in code; quiz UI (`ChatbotScreen`, `LessonDetailScreen`) **unreachable** | UI audit |
| XP / streaks / badges | Implemented, local | `GamificationRepository` |
| Trials list + PDF lab report | Implemented, **unreachable** | `AppNavigation.kt:53` |
| Teacher workspace (saved lessons) | Implemented, **unreachable** | no route caller |
| Specimen identification | Implemented, unverified | `IdentifyViewModel` |
| Translation + TTS | Implemented, unverified; Khaya path differs between app and backend | `/translate` vs `/v1/translate` |
| Login / accounts | **Fake** (role toggle) | `AppModeViewModel.kt:29` |
| Settings persistence | **Missing** (in-memory) | `AccessibilityViewModel` |
| Live classroom | **Broken** in default config, prototype-only backend | cleartext + in-memory Map |
| iOS app | **Not buildable** (loose Swift files, no Xcode project) | `ios/README.md` |

## 7. Missing functionality (needed for the value proposition)
- A working, safe way to reach AI services from a released app (today: key in APK or a broken proxy).
- Reachable quiz flow (mastery logic exists but the learner cannot reach it from navigation).
- Reachable trials history.
- Persisted role and settings.
- Labs that genuinely work offline.

## 8. UX inconsistencies
- "Login" buttons that do not log in; "Profile" tab that is the Settings screen, no logout.
- Copy points to features that do not exist ("Generate a simulation in the Simulate tab" — there is no Simulate tab).
- "DNA Replication" lab opens Genetics. "Coming soon" chip in the lab gallery.
- Genetics screen nests its own top bar inside the app's top bar.
- Errors shown as raw technical text ("Couldn't reach BioMate: HTTP 401").

## 9. Product risks
- **Trust / safety:** an AI tutor for minors with no content safety guardrails or reporting path. [A: needs owner policy]
- **Data protection:** learner data is local only today (low risk); any server-side classroom data about minors raises privacy obligations (Ghana Data Protection Act, 2012). [A]
- **Cost:** any leaked or extractable key, or an open proxy, lets anyone spend the owner's OpenAI budget.
- **Accuracy:** AI answers presented as curriculum-grounded with no source content behind them (full curriculum text is not in the repo).

## 10. MVP recommendation
Ship the **learner experience** end to end, offline-first, with AI through a hardened backend:
1. Topics + all working labs (fix Transport offline and Photosynthesis compare).
2. AI tutor, topic AI and lab AI panel via the backend (no keys in the APK).
3. Quiz → mastery → review loop reachable from topics.
4. Trials history + PDF export reachable.
5. Persisted role choice and settings; honest "Choose your role" instead of fake login.
6. Translation via the backend (after confirming the Khaya endpoint).

## 11. Defer (not MVP)
- Live teacher classroom (needs real accounts, persistence and privacy review).
- iOS app.
- Human Heart / Ecosystem Builder labs, DNA Replication lab.
- AI image generation.
- Specimen identification (keep the code; enable once backend vision cost limits exist) — **owner decision**.

## Open questions for the owner
1. Is the teacher classroom required for the first release? (Recommendation: defer.)
2. Do learners need accounts / cloud sync for the MVP? (Recommendation: no — local-first.)
3. Which Khaya (GhanaNLP) endpoint/version is the account on?
4. Content-safety policy for an AI tutor used by minors.
