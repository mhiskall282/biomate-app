# Cultural Bio — Year 1 Biology, Culturally Responsive AI App

A native Android (Kotlin + Jetpack Compose) app skeleton for teaching Year 1
Biology through AI-generated, culturally grounded simulations, with built-in
translation into Ghanaian languages.

## What's included

- **Home** — app overview.
- **Simulate** — enter a biology topic (+ optional cultural angle) and the
  app calls OpenAI's Chat Completions API with a system prompt tuned to
  generate an enquiry-based, culturally responsive teaching scenario:
  a local-context story, 2–3 open discussion questions, the underlying
  concept explained clearly, and a low-cost classroom/field activity.
- **Translate** — send any text (e.g. the generated simulation) to the
  Khaya AI (GhanaNLP) translation API and get it back in Twi, Ewe, Ga,
  Dagbani, or Frafra.
- **Access** — a dedicated accessibility settings tab, shared instantly
  across every other screen:
  - **Vision**: read-aloud-by-default toggle (uses Android's built-in
    text-to-speech on generated simulations and translations), high
    contrast mode, and an in-app text size slider (100%–160%,
    independent of system font scale).
  - **Hearing**: no dedicated toggle needed — every feature is
    text-first by design, so nothing depends on sound to be usable.
  - **Motor**: a "larger touch targets" toggle that grows every button
    and field to 64dp, plus a microphone button on every text field
    (topic, cultural angle, translation source) that dictates via
    Android's built-in speech recognizer instead of typing.
  - **Cognitive/learning**: a "simplified language" toggle that changes
    the AI system prompt to use shorter sentences and define technical
    terms, plus a dyslexia-friendly spacing toggle that widens letter
    spacing and line height app-wide (both take effect immediately,
    no restart needed).

## Setup

1. Open the project root in Android Studio (Koala or newer).
2. Copy `local.properties.example` to `local.properties` in the project
   root, and fill in:
   - `sdk.dir` — your local Android SDK path (Android Studio usually
     fills this in automatically).
   - `OPENAI_API_KEY` — from https://platform.openai.com/api-keys
   - `KHAYA_API_KEY` — from https://translation.ghananlp.org (sign up,
     then find your subscription key in the developer portal)
3. **Check the Khaya base URL and auth header.** `NetworkModule.kt` uses
   a best-guess base URL (`https://translation-api.ghananlp.org/`) and
   the `Ocp-Apim-Subscription-Key` header, which is standard for Azure
   API Management deployments (Khaya is hosted on Azure APIM). Once
   you're signed in to the Khaya developer portal, confirm the exact
   base URL and header name on your account's API reference page and
   update `NetworkModule.kt` / `ApiServices.kt` if they differ.
4. Sync Gradle and run on a device or emulator (minSdk 24).

## Where to extend next

- **Persist history**: currently each generated simulation/translation
  lives only in memory (ViewModel state) and disappears on rotation-safe
  navigation away + back. Add a Room database if you want a saved
  library of simulations per topic.
- **Offline/low-connectivity mode**: many target classrooms may have
  unreliable internet — consider caching recent results and showing a
  clear offline state rather than a raw network error.
- **Auth/user accounts**: if you want teachers to save and share
  simulations, you'll need a backend (Firebase is the fastest path from
  here).
- **Content moderation**: since this generates content for a classroom,
  consider a review step before generated text reaches students,
  especially for a public/multi-teacher deployment.
- **Speech features**: Khaya also offers ASR and text-to-speech —
  useful if you want students to hear translations spoken aloud.

## Security note

Never commit `local.properties` or hardcode API keys directly in
source files — both would leak your keys if the project is pushed to a
public repo. The `.gitignore` here already excludes `local.properties`.

## Topics, Assessment & Adaptive Learning enhancement

The project now contains a separate curriculum-driven learning layer.

### Curriculum source
The included `app/src/main/assets/curriculum_topics.json` is seeded from the supplied Ghana Ministry of Education Year 2 Biology Learner Material (2025) and aligned to the corresponding Teacher Material focal areas. The initial index contains the 24 weekly focal areas from the supplied Teacher Material.

### New architecture

`Strand → Sub-strand → Topic → Source Content → Assessment → Attempt → Concept Performance → Mastery → Recommendation`

- `learning/LearningModels.kt` — curriculum, question, attempt, mastery and recommendation models.
- `learning/LearningDatabase.kt` — Room persistence for topic progress and concept-level attempts.
- `learning/CurriculumRepository.kt` — imports the curriculum topic catalogue from assets.
- `learning/AssessmentRepository.kt` — curriculum-grounded OpenAI assessment generation with a safe local fallback.
- `learning/AdaptiveLearningEngine.kt` — mastery, difficulty adjustment and intervention recommendations.
- `learning/LearningViewModel.kt` — coordinates content, assessment, attempts, XP and dashboard data.
- `ui/screens/TopicsScreen.kt` — Strand/Sub-strand/Topic navigation.
- `ui/screens/TopicDetailScreen.kt` — source content, learning sections, practice and assessment entry.
- `ui/screens/AssessmentScreen.kt` — generated objective/short-answer assessment and immediate feedback.
- `ui/screens/ProgressScreen.kt` — mastery, XP, level, strengths, weak areas and recommendation.

### Important integration note
This is an enhancement layer on the existing project. Existing translation, accessibility, YouTube and OpenAI simulation functionality is retained. The previous free-form `AI Simulation Generator` is no longer the primary learning entry point; simulations should be launched from the relevant topic as an intervention/activity.

The next production step is to connect the existing SVG simulations (Genetics, Transport, Food Web, Enzyme Kinetics and Meiosis) to topic concepts and to pass their learner events into the same Room/assessment mastery pipeline.
