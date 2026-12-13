# BioMate — File Map

Quick reference for every major file/folder in this repo.

## Root
- `README.md` — full feature list, what's built vs. deferred and why
- `SETUP.md` — clone → local run → hosted backend → APK → Play Store → iOS
- `docs/ARCHITECTURE.md` — system diagram (Mermaid, renders on GitHub)
- `docs/FILE_MAP.md` — this file
- `local.properties.example` → copy to `local.properties` (Android keys + backend-proxy toggle)
- `signing.properties.example` → copy to `signing.properties` (release signing, only needed for `bundleRelease`)
- `scripts/build-debug-apk.sh`, `scripts/build-release-aab.sh` — one-command builds
- `gradlew`, `gradlew.bat`, `gradle/wrapper/` — real Gradle 8.7 wrapper, no separate Gradle install needed

## `app/src/main/java/com/biomate/app/` (Android, Kotlin)
- `MainActivity.kt` — Compose entry point, owns the two Activity-scoped ViewModels (Accessibility, AppMode)
- `BioMateApplication.kt` — initializes `AppContainer`, watches connectivity to flush the offline queue
- `data/AppContainer.kt` — manual DI container wiring every repository to the Room database
- `data/ConnectivityObserver.kt` — online/offline Flow used for offline UX and caching decisions
- `data/OfflineGlossary.kt` — bundled biology glossary, works with zero connectivity
- `data/remote/` — `Models.kt` (DTOs), `ApiServices.kt` (Retrofit interfaces), `NetworkModule.kt` (Retrofit clients + the backend-proxy switch)
- `data/local/` — `Entities.kt` (14 Room tables), `Daos.kt`, `AppDatabase.kt`
- `data/repository/` — one repository per concern: `SimulationRepository` (AI generation, quiz, illustration, video, identify), `TranslationRepository`, `WorkspaceRepository`, `AnalyticsRepository`, `LearningRepository` (adaptive mastery + spaced repetition), `GamificationRepository`, `ClassroomRepository`, `SpecimenRepository`, `SimulationTrialRepository`
- `viewmodel/` — one per screen or shared concern; `AccessibilityViewModel` and `AppModeViewModel` are Activity-scoped and shared across every screen
- `ui/screens/` — every screen; `ui/components/Components.kt` holds shared composables (`EmptyState`, `TypingIndicator`, `OfflineBanner`, `QuizQuestionCard`, `SimSlider`)
- `ui/theme/Theme.kt` — palette, dark/high-contrast/dyslexia-spacing/text-scale logic
- `navigation/AppNavigation.kt` — the nav graph: 5 bottom tabs + pushed (non-tab) destinations
- `util/` — `TextToSpeechHelper.kt`, `VoiceInput.kt`, `PdfExporter.kt`

## `backend-example/` (Node/Express — reference, not deployed by default)
- `server.js` — proxies OpenAI chat-completions and image-generation calls; one route already covers quiz/vision/identify/trial-explanation too, since they're all the same endpoint with a different body
- `.env.example` → copy to `.env` locally (or set the same vars in your host's dashboard when deployed)
- `package.json` — `npm start` / `npm run dev`

## `ios/` (SwiftUI — starter scaffold, not full parity — see `ios/README.md`)
- `BioMateiOS/BioMateiOSApp.swift` — app entry point
- `BioMateiOS/BioMateConfig.swift` — same backend-proxy switch as Android's `NetworkModule.kt`
- `BioMateiOS/Networking/APIClient.swift` — async/await networking
- `BioMateiOS/Models/Models.swift` — Codable request/response shapes
- `BioMateiOS/ViewModels/`, `BioMateiOS/Views/` — Home, Simulate, Translate only

## Where a new feature would go
Adding a screen: a `data/repository/` function (if it needs network/DB) →
a `viewmodel/` class exposing UI state → a `ui/screens/` composable →
a route in `navigation/AppNavigation.kt`. Every existing feature follows
exactly this path, so it's the pattern to copy.
