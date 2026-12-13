# BioMate iOS — Starter Scaffold

**Read this before expecting feature parity with the Android app.**

This is a genuine, working-pattern SwiftUI starting point — not a full
port. Claude cannot compile or run Swift/Xcode in the environment this
was built in, unlike the Android code (which at least got a structural
brace/paren/import consistency pass). Treat this as reviewed-but-
unverified source, more so than the Android side.

## What's here

- `BioMateiOSApp.swift` — app entry point
- `Views/ContentView.swift` — 3-tab container (Home, Simulate, Translate)
- `Views/HomeView.swift`, `SimulateView.swift`, `TranslateView.swift`
- `ViewModels/` — `ObservableObject` view models, one per screen, mirroring
  the Android app's ViewModel layer
- `Networking/APIClient.swift` — async/await URLSession networking,
  mirroring `NetworkModule.kt`'s backend-proxy pattern (see
  `BioMateConfig.swift` for the same `useBackendProxy` switch Android has)
- `Models/Models.swift` — Codable structs for the chat-completions and
  Khaya-translation requests this scaffold actually uses

## What's NOT here (all exist in the Android app only)

- Adaptive learning (per-topic mastery, spaced repetition, AI tutor memory)
- Gamification (XP, streaks, badges, weekly challenge)
- The four interactive simulations (Photosynthesis, Mitosis, Genetics, Enzyme Kinetics)
- Photo-based specimen identification
- Quiz generation and taking
- Workspace (saved lessons, notes, PDF export, sharing)
- Classrooms
- Room-equivalent local persistence (offline caching, everything is
  request/response only right now)
- Accessibility settings (TTS, voice input, high contrast, text scale, etc.)
- Teacher/Student mode

Porting any of these follows the same repository-then-ViewModel-then-
View pattern already established — there's nothing architecturally
blocking it, it's just not done yet.

## Setting it up in Xcode

There's no `.xcodeproj` file here — generating one by hand without Xcode
to verify it risks a project file that doesn't even open, which is worse
than no project file. Instead:

1. Open Xcode → **File → New → Project → iOS → App**
2. Product Name: `BioMateiOS`. Interface: **SwiftUI**. Language: **Swift**.
3. Once created, **delete** the default `ContentView.swift` Xcode
   generated (you're replacing it with the one here).
4. Drag the `Models/`, `Networking/`, `ViewModels/`, `Views/` folders
   (and `BioMateConfig.swift`, `BioMateiOSApp.swift`) from this `ios/`
   folder into your new Xcode project in Finder/Xcode's navigator —
   check "Copy items if needed" when prompted.
5. Open `BioMateConfig.swift` and fill in your OpenAI key (or point
   `backendBaseURL` at your deployed backend and set `useBackendProxy = true`
   — see the root `SETUP.md`) and your Khaya key.
6. Build and run (⌘R) on a simulator or device.

Minimum deployment target: iOS 16 (uses `NavigationStack`, `.tag()` with
`Hashable`, and structured concurrency — all iOS 16+).
