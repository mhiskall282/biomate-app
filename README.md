# BioMate
### Culturally Responsive, AI-Powered Biology Learning — Native Android

## Unified AI Architecture: "One BioMate AI"

BioMate has transitioned from fragmented AI implementations to a **Unified Context-Aware Tutor Platform**. This architecture ensures that whether a learner is reading a topic, running a simulation, or taking a quiz, they are interacting with the same intelligent tutor that understands their entire educational journey.

### Core Architectural Principle
> **One BioMate AI engine. Multiple educational contexts.**

- **Centralized AI Service (`BioMateAIService`)**: A single entry point for all AI functionality (tutoring, content generation, vision identification, and quiz generation).
- **Structured Context Model (`BioMateAIContext`)**: Every AI request carries rich metadata: **Strand → Sub-strand → Topic → Concept**, along with real-time **Simulation State** and **Learner Mastery** data.
- **Curriculum-First Grounding**: AI responses are strictly grounded in the Ghana SHS Biology curriculum, using standardized terminology and approved pedagogical scaffolding.
- **Adaptive Remediation**: The engine automatically identifies weak topics from the learner's history and injects "Adaptive Notes" to simplify explanations or revisit prerequisites when needed.
- **Ghanaian Contextualization**: Centralized system prompts (`BioMatePromptProvider`) ensure consistent use of local examples (e.g., cocoa farming, local ecosystems, Ghanaian school labs) to enhance scientific clarity without sacrificing scientific accuracy.

## What's in this build

**Architecture:** ViewModel -> Repository -> Remote/Local data sources (centralized AI orchestration).
- `data/repository/BioMateAIService.kt` — The master AI engine managing LLM orchestration and context injection.
- `data/repository/BioMatePromptProvider.kt` — Centralized store for version-controlled pedagogical templates (System, Content, Quiz, Vision, Simulation).
- `ui/components/SimulationAiPanel.kt` — A unified UI component used across all labs to provide context-aware hints and explanations.
- `data/local/` — Room database with 12 tables tracking mastery, review schedules, and gamification deterministically.
- `data/AppContainer.kt` — Manual DI container wiring the unified service architecture.

## Interactive Simulations (5 of 9 built)

`ui/screens/SimulationsScreen.kt` is a registry-driven gallery. **Five** simulations are fully built as working, context-aware interactives (no network needed for the core mechanic):

- **Membrane Transport** (built): A scientifically accurate virtual lab modeling random molecular motion (Brownian motion) vs. net diffusion. Features selectively permeable membranes, water potential (kPa) calculations, and biological responses (lysis/plasmolysis) with live graphing and inquiry-based prediction tracking.
- **Photosynthesis** (built): light/CO2/temperature/water sliders drive a live rate calculation modeled on the "law of limiting factors" with a live Canvas bar chart.
- **Mitosis** (built): Sequencing activity for cell division stages.
- **Genetics Cross** (built): live Punnett square generator for Monohybrid and Dihybrid inheritance.
- **Enzyme Kinetics** (built): sliders modeling Michaelis-Menten saturation and denaturation threshold.
- Food Web, Human Heart, Ecosystem Builder, Meiosis — stubbed or in development, ready to slot in via the unified AI panels.

**Trial history + PDF lab reports:** Photosynthesis, Enzyme Kinetics, and Membrane Transport include "Save trial" functionality and optional "Explain with AI" buttons (routed through the unified `aiService`). "My Trials" lists every saved run and exports them to one PDF lab report.

## Structured Specimen Identification

`identifySpecimen` now uses OpenAI's vision completions via the unified `aiService` to provide structured JSON data (common name, scientific name, confidence, taxonomy, description, habitat/care) for photographed leaves, insects, or slides. Identifications are cached locally and shown on the Identify screen.

## Adaptive Learning & Gamification

- **Mastery-Based Personalization**: Every quiz result updates a rolling mastery record per topic. The AI uses this to provide targeted feedback or revisit prerequisites for "Developing" topics.
- **Recommendation Engine**: Surfacing the weakest concepts on the Home dashboard for immediate remediation.
- **Interval-Based Review**: Spaced repetition algorithm (1, 3, 7 day intervals) prioritizing application-style reasoning questions.
- **Gamification**: XP, daily-use streaks, and rule-based badges awarded for study milestones.

## Setup

1. Open the project root in Android Studio (Koala or newer).
2. Fill `local.properties` with your `OPENAI_API_KEY`, `KHAYA_API_KEY`, and `YOUTUBE_API_KEY`.
3. Sync Gradle and run on a device or emulator (minSdk 24).

## Security & Scaling

Every API key is currently embedded in the app via `BuildConfig`. For production, the architecture is ready to switch to a **Backend Proxy** model:
```
Android App  -->  BioMate Backend  -->  AI Providers (OpenAI/GhanaNLP/YouTube)
```
`backend-example/server.js` provides a minimal reference for this proxy pattern.
