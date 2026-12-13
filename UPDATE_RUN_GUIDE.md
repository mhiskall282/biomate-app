# BioMate Curriculum + AI + Simulation Update — Run Guide

## 1. Open the updated project

Open:

`BioMate_2/BioMate`

in Android Studio. Open the folder containing `settings.gradle.kts`.

## 2. Use JDK 17

Android Studio → Settings → Build Tools → Gradle → Gradle JDK → JDK 17.

## 3. Configure local.properties

Copy `local.properties.example` to `local.properties`.

For a quick development test you may use direct APIs:

```properties
OPENAI_API_KEY=your-key
KHAYA_API_KEY=your-khaya-key
YOUTUBE_API_KEY=your-youtube-key
USE_BACKEND_PROXY=false
KHAYA_BASE_URL=https://translation-api.ghananlp.org/
```

For a real deployment, do not ship provider secrets. Use the backend proxy instead:

```properties
USE_BACKEND_PROXY=true
BACKEND_BASE_URL=https://YOUR-BIOMATE-BACKEND/
BACKEND_APP_TOKEN=your-long-random-token
```

The URL must end in `/` for Retrofit.

## 4. Khaya translation

The project uses the GhanaNLP Khaya Translation API v2 pattern with the API host:

`https://translation-api.ghananlp.org/`

Translation requests use `POST /v1/translate` with:

- `Ocp-Apim-Subscription-Key`
- JSON body `{ "in": "...", "lang": "en-tw" }`

The supplied developer portal is:

https://translation.ghananlp.org/api-details#api=khaya-translation-api-v2&operation=get-languages-list

For production, keep the Khaya subscription key on the backend.

## 5. Run the backend locally

Open a terminal:

```bash
cd backend-example
npm install
```

Create `.env` from `.env.example`:

```env
OPENAI_API_KEY=...
KHAYA_API_KEY=...
YOUTUBE_API_KEY=...
BIOMATE_APP_TOKEN=choose-a-long-random-token
PORT=3000
```

Start:

```bash
npm start
```

Check:

`http://localhost:3000/health`

Expected:

```json
{"status":"ok","service":"biomate-api"}
```

## 6. Connect Android Emulator to the local backend

Use:

```properties
USE_BACKEND_PROXY=true
BACKEND_BASE_URL=http://10.0.2.2:3000/
BACKEND_APP_TOKEN=choose-a-long-random-token
```

`10.0.2.2` is the Android emulator alias for the host computer.

## 7. Sync Gradle

Android Studio → File → Sync Project with Gradle Files.

Resolve any SDK download prompts before running.

## 8. Create emulator

Device Manager → Create Device → Pixel 7/8 → Android 14 / API 34 for the current project baseline.

## 9. Run

Select `app` and the emulator, then press Run.

The new flow is:

DNA splash → role selection → Learner or Facilitator experience.

## 10. Test the curriculum flow

Learner:

Home → Topics → select a topic → topic contents → Ask BioMate.

The AI receives the topic, summary, subtopics and learner question and is instructed to stay curriculum-grounded and use Ghanaian contexts appropriately.

## 11. Test simulations

Lab now includes:

- Photosynthesis
- Mitosis
- Meiosis
- Genetics & Inheritance
- Enzyme Kinetics
- Membrane Transport
- Food Web

Transport exposes actual inside/outside concentrations and calculates the concentration gradient and relative flux rather than merely animating movement.

## 12. Test facilitator synchronization

1. Start the backend.
2. Run one emulator as facilitator.
3. Login as Facilitator.
4. Open Classroom.
5. Enter a class code.
6. Run a second emulator/device as learner.
7. Login as Learner.
8. Open Classroom and join with the same code.
9. The learner's presence/activity is sent to the backend.
10. Facilitator refresh/polling displays active learners and scheduled assignments.

This prototype uses in-memory server state. For production, replace the in-memory classroom store with PostgreSQL/Supabase/Firebase and real user accounts.

## 13. Build debug APK

Android Studio → Build → Generate App Bundles or APKs → Generate APKs.

Or, once Gradle is available locally:

```bash
./gradlew assembleDebug
```

APK:

`app/build/outputs/apk/debug/app-debug.apk`

## 14. Important current limitation

The update cannot be fully compiled inside the isolated coding environment because the Gradle 8.7 distribution is not cached and this environment cannot download it. Android Studio on your machine will perform the normal Gradle dependency resolution.

The source update has been assembled and the Node backend passes its JavaScript syntax check.
