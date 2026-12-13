# Test Results

## 2026-12-13 — Baseline (commit `a7c4451`, prototype as found)
Machine: Windows 10, JDK 21.0.13, Node 22.11, no Android SDK.

| Suite | Command | Result | Notes |
|---|---|---|---|
| Gradle configure | `./gradlew help` | ✅ BUILD SUCCESSFUL | Gradle 9.1.0 + AGP 8.5.0; Gradle-10 deprecation warnings |
| Android compile | `./gradlew :app:compileDebugKotlin` | ❌ FAILED | "SDK location not found" — no Android SDK on machine |
| Android unit tests | — | ⛔ not run | Blocked by SDK; only template test exists |
| Android lint | — | ⛔ not run | Blocked by SDK |
| Instrumented/UI tests | — | ⛔ not run | No device/emulator; VT-x disabled |
| Backend install/audit | `npm install && npm audit` | ✅ 71 packages, 0 vulnerabilities | No lockfile in repo |
| Backend startup w/o key | `node server.js` | ✅ fails fast as coded | "Missing OPENAI_API_KEY" |
| Backend `/health` | `curl` | ✅ `{"status":"ok","service":"biomate-api"}` | |
| Backend auth | `curl` without token | ✅ 401 | |
| Backend default token | `curl` with `dev-biomate-token` | ❌ accepted and forwarded to OpenAI | Security defect E-06 |
| Backend CORS | `curl` with foreign Origin | ❌ `Access-Control-Allow-Origin: *` | E-06 |
| HTML labs (Playwright, Edge 159) | 5 labs × desktop/mobile × online/offline = 20 runs | ⚠️ 14 clean, 6 with errors | See below |

HTML lab details:
- Genetics, Mitosis, Meiosis: 0 errors in all 12 runs; no horizontal overflow; bridge calls observed.
- Photosynthesis: `pageerror: compareExperiment is not defined` in all 4 runs (button "Compare 20% vs 80%").
- Transport: offline → CDN Chart.js blocked → `Chart is not defined`; graph blank, sim counters stay 0 (2 runs). Online desktop: one 404 console error (likely missing favicon; unverified).

Known limitations: Android app behaviour is entirely unverified on this machine.
