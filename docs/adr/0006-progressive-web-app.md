# ADR-0006: Rebuild the client as a Progressive Web App (supersedes ADR-0001)

Status: **Accepted** by the product owner, 2026-12-13 · Supersedes: ADR-0001

## Context
- The native Android prototype cannot be built or run on the team's workstation: no Android SDK, CPU virtualization disabled (no emulator), 16 GB free disk. Nothing about it could be verified (ENGINEERING_AUDIT E-01).
- About 4.8k of the prototype's ~13k lines are already HTML/JS labs. The remaining Kotlin is mostly screens around a small amount of logic (curriculum data, mastery, review scheduling, XP) and network calls.
- The owner asked whether a PWA would be safer and faster, and decided to go PWA.

## Problem
Which client technology lets us ship a verified MVP soonest without lowering quality?

## Options considered
1. **Keep native Android** (ADR-0001). Needs SDK install + physical device for every check; two languages (Kotlin + JS labs).
2. **PWA** (TypeScript + React, installable, offline via service worker). Optionally wrapped later as a Trusted Web Activity for the Play Store.
3. Cross-platform native (Flutter/React Native). Full rewrite *and* still needs Android tooling.

## Decision
Option 2.

## Rationale (feasibility assessment)
| Factor | Native Android | PWA |
|---|---|---|
| Can be built & tested on this machine | No (needs SDK + device) | **Yes** — Node + Edge already installed |
| Automated end-to-end tests of real journeys | Needs emulator/device | **Playwright, headless, in CI** |
| Reuse of existing labs | WebView | **Direct** (same HTML, iframe) |
| Offline | Room + assets | Service worker precache + IndexedDB |
| Install / distribution | APK/Play Store | "Add to home screen" from a URL; Play Store via TWA later |
| Camera (Identify) | Intent | `<input type="file" capture>` |
| Text-to-speech | Android TTS | Web Speech API (voice availability varies by device) |
| Secrets | Easy to leak in APK | Same rule: secrets only on the backend |
| Updates | Store release | Instant on next load |
| One deployable with the backend | No | **Yes** — backend serves the PWA (same origin, no CORS) |

## Trade-offs / what we lose
- No native Room migrations story; IndexedDB needs its own versioned upgrades.
- iOS Safari PWA limits (storage eviction after inactivity, push limits). Acceptable: Android is the target.
- Ghanaian-language TTS voices are rarely present in browsers; read-aloud works reliably only for English.
- Background sync is limited; the offline queue flushes when the app is open and back online.
- The Kotlin code is retired (kept in `legacy/android-prototype/` and in git history for reference).

## Consequences
- New `web/` app (Vite + React + TypeScript + vite-plugin-pwa), `backend/` hardened and serving `web/dist`.
- ADR-0002 (backend-only provider access), ADR-0003 (Node backend), ADR-0004 (no accounts) still apply.
- ADR-0005 (Room migrations) is superseded by versioned IndexedDB upgrades (`web/src/data/db.ts`).
- Decisions D1 (SDK install) and D2 (device/emulator) from the roadmap are no longer needed.

## Amendment (2026-12-13): no app token
ADR-0003 planned a shared app token for the Android client. In a public web app that token would be in the page source and would add no protection, so the PWA uses none. Rate limiting per IP, a global daily AI cap, fixed model and token caps, and an OpenAI project budget (D8) bound abuse and cost instead.
