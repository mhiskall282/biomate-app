# BioMate — Engineering Audit

Date: 2026-12-13 · Baseline commit: `a7c4451` · Auditor: Claude Code (principal-engineer role) for John Okyere.
Evidence types: **code** (file:line), **run** (command executed on the audit machine), **browser** (Playwright on Edge 159).
Severity: P0 critical · P1 high · P2 medium · P3 low.

> **Status note (2026-12-13):** this audit describes the prototype baseline. The PWA rebuild (ADR-0006) addresses the findings; current status is tracked in `RISK_REGISTER.md` and `TEST_RESULTS.md`.

## 1. Current architecture
```
Android app (Kotlin 1.9.24, Compose BOM 2024.06, AGP 8.5.0, Gradle wrapper 9.1.0)
 UI (Compose screens, 5 WebView HTML labs)
  → ViewModels (mutableStateOf, viewModelScope)
   → Repositories (AppContainer service locator)
     → Room (14 tables, v3, destructive migration)
     → Retrofit → OpenAI | Khaya | YouTube  (keys from BuildConfig)
                 → backend-example (Express, optional "proxy" mode)
```
Layering (UI → VM → Repository → data) is sound and worth keeping. Problems are in configuration, security, reachability and verification, not in the overall shape.

## 2. Technology stack
| Area | Choice | Assessment |
|---|---|---|
| Language/UI | Kotlin + Jetpack Compose + Material 3 | Appropriate; keep |
| DI | Manual `AppContainer` object | Appropriate for size; keep |
| Persistence | Room 2.6.1 + KSP | Appropriate; migrations missing |
| Network | Retrofit 2.11, OkHttp 4.12, Gson | Appropriate |
| Labs | HTML/JS in `assets/` via WebView (5) + Compose (2) | Acceptable; offline gap |
| Backend | Node/Express 4, 55 lines, no lockfile, no tests | Prototype |
| iOS | 11 loose Swift files | Not a project |
| Tests | Template `2 + 2 == 4` tests only | No real coverage |
| CI | None | — |

## 3. Findings

### E-01 · The Android app cannot be built on the audit machine — P0 (blocker for verification)
- **Evidence (run):** no Android SDK, Android Studio, `adb` or emulator present; `local.properties` points to another computer's SDK (`C:\Users\UEW LIBRARY\...`). CPU virtualization is disabled in firmware (`VirtualizationFirmwareEnabled=False`), so an emulator cannot run here. Disk: 16 GB free (94 % used).
- **Impact:** nothing about the Android runtime can be verified here; compile, unit tests and lint need the SDK; on-device checks need a USB phone or virtualization enabled in BIOS.
- **Fix:** install Android command-line tools + platform 34 + build-tools (owner approval needed: ~1–2 GB incl. Gradle caches). Use a physical device for runtime checks. CI (GitHub Actions) provides an independent build environment.

### E-02 · Toolchain pairing AGP 8.5.0 + Gradle 9.1.0 is outside the documented support matrix — P2
- **Evidence (code):** `build.gradle.kts:2` AGP 8.5.0; wrapper Gradle 9.1.0.
- **Evidence (run):** `./gradlew help` → BUILD SUCCESSFUL (project configures, with Gradle-10 deprecation warnings). `./gradlew :app:compileDebugKotlin` → FAILED: "SDK location not found" (E-01). Whether compilation works on this pairing is **unverified**. A debug APK was built on 26 Aug on another machine.
- **Fix:** once the SDK exists, compile; if it fails, pin the wrapper to a Gradle 8.x release AGP 8.5 documents as supported. Do not upgrade AGP/Kotlin speculatively.

### E-03 · Real OpenAI secret in the working tree, not ignored — P0
- **Evidence:** `backend-example/.env.txt` holds a real OpenAI project API key; the original `.gitignore` only ignored `.env`. The target GitHub repo is **public**.
- **Done:** `.gitignore` hardened, baseline commit scanned (0 hits); file never committed.
- **Remaining (owner):** revoke/rotate the key in the OpenAI dashboard — it has existed in plain text on shared machines and in a folder that was being copied around.

### E-04 · Provider API keys compiled into the APK — P0 for release
- **Evidence:** `app/build.gradle.kts:38-73` → `BuildConfig.OPENAI_API_KEY`, `KHAYA_API_KEY`, `YOUTUBE_API_KEY`; `isMinifyEnabled = false`. Any APK built with keys exposes them to anyone who unzips it.
- **Fix:** all provider calls go through the backend; remove provider keys from the app (ADR-0002).

### E-05 · "Backend proxy" mode is broken end to end — P1
- **Evidence (code + run):** server requires `X-BioMate-App-Token` on `/v1/chat/completions` (`server.js:17,23`), but `OpenAIApiService` never sends it (`ApiServices.kt:10-35`) → every AI call 401. Empty `BACKEND_BASE_URL` makes Retrofit throw. Khaya path `/translate` (app) vs `/v1/translate` (server). YouTube never proxied.
- **Fix:** one backend client with an auth interceptor; contract tests on both sides.

### E-06 · Backend is an open relay with a public default token — P0 for release
- **Evidence (run):** `curl` with header `X-BioMate-App-Token: dev-biomate-token` (hardcoded default, `server.js:9` and `build.gradle.kts`) was forwarded to OpenAI. Request bodies pass through unchanged (client picks model/max tokens). No rate limit, CORS `*`, `X-Powered-By` exposed, `e.message` returned to clients, 10 MB JSON limit, in-memory classroom store with no size cap.
- **Fix:** backend builds provider requests itself from a narrow validated contract (fixed model, capped tokens), rate limiting, helmet, no error leakage, required secret config at startup, tests (ADR-0003).

### E-07 · Fake authentication — P1
- **Evidence:** `AppModeViewModel.kt:29` `login()` only sets flags; buttons say "Learner Login"/"Facilitator Login"; any user can switch role in Settings.
- **Fix (MVP):** honest, persisted role choice (no accounts); real accounts only if the live classroom is in scope (ADR-0004).

### E-08 · Core screens unreachable / dead code — P1
- **Evidence:** `onOpenTrials = {}`, `onOpenLesson = {}` (`AppNavigation.kt:49,53,66`); `ChatbotScreen`, `LessonDetailScreen`, `TrialsScreen`, `WorkspaceScreen` have no caller; native `MitosisSimScreen`/`PhotosynthesisSimScreen` replaced by HTML versions; `src/main/kotlin/.../simulations/*` duplicates with **hardcoded fake AI replies**; nested `app/Curriculum Manual Update/` (separate old project); stray `app/index.html`, `app/Transport_Simulation.html`, `app/Meiosis_Kts.main.kts`, empty `app/Curriculum_Update`; template tests in `com.example.myapplication`; `include(":app")` twice.
- **Fix:** route what the MVP needs (quiz, trials), delete the rest in one reviewed commit.

### E-09 · HTML lab defects — P1
- **Evidence (browser):** Transport lab loads unpinned Chart.js from jsDelivr; offline → `Chart is not defined`, blank graph, sim does not update. Photosynthesis "Compare 20% vs 80%" → `compareExperiment is not defined` (`photosynthesis_lab.html:128`). `PhotosynthesisHtmlSimScreen.kt:25` injects AI text into a `javascript:` URL escaping only `'`. Transport `onPrediction` bridge is empty. Bridge JSON errors swallowed silently.
- **Fix:** bundle a pinned Chart.js in `assets/`, implement `compareExperiment`, pass data to JS via `evaluateJavascript` with JSON encoding, Playwright regression tests for every lab.

### E-10 · Data integrity — P2
- **Evidence:** `fallbackToDestructiveMigration()` (`AppContainer.kt:46-48`) wipes all learner progress on any schema change; `exportSchema = false`; no indices/FKs (`assignments.classroomId`, `favorites` duplicates); read-modify-write without transactions in `LearningRepository.recordQuizResult` and `GamificationRepository.awardXp` (concurrent on app start → lost updates); offline queue re-queues duplicates on flush and retries forever; two flushes can run concurrently.
- **Fix:** export schema + real migrations from v3, `@Transaction`/atomic SQL updates, queue with attempt cap and a single-flight mutex, unique indices.

### E-11 · Correctness bugs in learning logic — P2
- Quiz with no auto-gradable questions recorded as **0 %**, lowering mastery (`ChatViewModel.kt:177-193`, duplicated in `LessonDetailViewModel.kt:77-92`).
- Review boundaries: score exactly 90 → +3 days, exactly 70 → reset to 1; no interval cap; 24 h millis rather than calendar days (`LearningRepository.kt:62-72`).
- `observeDueReviews()` freezes "now" at subscription time.
- Streak uses a shared `SimpleDateFormat` (not thread-safe) in default timezone.
- Food Web hawk slider has no effect (`FoodWebSimScreen.kt:30-33`).
- Frafra mapped to `gaa`, which is the GhanaNLP code for Ga (unverified against the provider docs).

### E-12 · Error handling and resilience — P2
- Every repository catches `Exception`, including `CancellationException`, and shows raw `e.message` to learners.
- PDF export has no try/catch (`LessonDetailViewModel.kt:94-101`, `TrialsViewModel.kt:35-42`) → crash; `getExternalFilesDir` may be null; `PdfDocument` not closed on failure.
- No retries/backoff; no write timeout.

### E-13 · Network & platform security — P2
- Debug builds log full bodies **and headers** (Authorization, subscription key, app token).
- Cleartext `http://10.0.2.2:3000/` default for classroom calls (blocked on API 28+, failure hidden by `runCatching`).
- `allowBackup="true"` with empty backup rules (learner DB included in cloud backup).
- WebViews: JS enabled, plain `WebViewClient` with no navigation allow-list; only local assets loaded today (low risk), but should block navigation away from `file:///android_asset/`.

### E-14 · Accessibility — P2 (unverified at runtime)
- Settings (text size, etc.) not persisted. Icon-only buttons need content descriptions (spot-check required on device). HTML labs: buttons are real `<button>`s (good); colour contrast not audited.

### E-15 · Performance — P3
- `LessonDao.observeAll` loads `imageBase64` blobs into list queries (CursorWindow 2 MB risk). Unbounded history tables. 5 s polling in classroom screen. Release build not minified (larger APK, keys readable).

### E-16 · Testing & CI — P1
- Zero meaningful tests; no CI; no lint config; backend has no tests or lockfile.

### E-17 · Documentation drift — P3
- README claims "5 of 9 labs", "12 tables", Photosynthesis temperature slider, "no network needed"; SETUP.md expects outputs the server does not print; `package.json` says "hardened". iOS README out of date.

## 4. Dependency assessment
| Dependency | Version | Note |
|---|---|---|
| AGP / Gradle | 8.5.0 / 9.1.0 | Configures OK; compile unverified (E-02) |
| Kotlin / Compose compiler | 1.9.24 / 1.5.14 | Consistent pair; Kotlin 1.9 is old but supported by AGP 8.5 |
| Compose BOM | 2024.06.00 | OK for MVP |
| Room | 2.6.1 | OK |
| Retrofit / OkHttp | 2.11 / 4.12 | OK |
| appcompat 1.6.1, material 1.10 (view system) | — | Likely unnecessary in a Compose-only app; verify then remove |
| espresso | 3.7.0 | Unused (no instrumented tests) |
| Backend express/cors/dotenv | ^4.19 / ^2.8 / ^16.4 | `npm audit`: 0 vulnerabilities (run, 2026-12-13); no lockfile |
| Chart.js (CDN, unpinned) | latest | Supply-chain + offline risk (E-09) |

## 5. What works (verified)
- Backend starts, `/health` responds, token check rejects missing token (run).
- Genetics, Mitosis, Meiosis HTML labs: no console errors online or offline, no horizontal overflow at 390 px and 1280 px, bridge calls fire (browser).
- Photosynthesis and Transport labs load and respond online, apart from the defects in E-09 (browser).

Everything else in the Android app is **implemented but unverified**.
