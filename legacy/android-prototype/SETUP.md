# BioMate — Setup Guide

Start to finish: cloning this repo, running it locally, building a test
APK, hosting the backend, and getting the app "online." Written for a
first-time contributor — every command is spelled out.

---

## 1. Clone the repo

```bash
git clone <your-repo-url>
cd BioMate
```

## 2. Android app — local setup

1. Open the `BioMate` folder in **Android Studio** (Koala or newer).
   Let it sync Gradle on first open (this build uses Room + KSP, so the
   first sync downloads the annotation processor — a bit slower than usual).
2. Copy `local.properties.example` → `local.properties`, and fill in:
   - `sdk.dir` — Android Studio usually fills this in automatically
   - `OPENAI_API_KEY` — from https://platform.openai.com/api-keys
   - `KHAYA_API_KEY` — from https://translation.ghananlp.org
   - `YOUTUBE_API_KEY` — from https://console.cloud.google.com (enable
     "YouTube Data API v3", then create an API key)
   - Leave `USE_BACKEND_PROXY=false` for now (see step 5 to change this later)
3. Run on an emulator or a device connected via USB with developer mode
   enabled (▶ button in Android Studio, or `Shift+F10`).

## 3. Backend — local setup (optional, for testing the proxy)

```bash
cd backend-example
npm install
cp .env.example .env
```
Open `.env` and set your real `OPENAI_API_KEY`. Then:
```bash
npm start
```
You should see `BioMate backend-proxy example listening on :3000`. Check
it's alive:
```bash
curl http://localhost:3000/health
# {"status":"ok"}
```

## 4. Hosting the backend (making it "online")

Any Node-friendly host works since this is a plain Express app with one
`PORT` env var and one dependency-install step. **Render** is a
straightforward option for a first deployment:

1. Push this repo to GitHub if you haven't already.
2. At [render.com](https://render.com), create a new **Web Service** and
   connect your GitHub repo.
3. Set:
   - **Root Directory**: `backend-example`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Under **Environment**, add `OPENAI_API_KEY` with your real key (do
   **not** put this in the repo — it's an environment variable set in
   Render's dashboard only).
5. Deploy. Render gives you a URL like `https://your-app.onrender.com`.
   Confirm it: `curl https://your-app.onrender.com/health`.

Free tiers on platforms like this typically spin down when idle and
take a few seconds to wake up on the first request after a quiet period
— fine for testing/a small class, worth knowing about, and something to
check against the current pricing page for whichever host you pick
before relying on it for real use. Railway and Fly.io work the same way
if you'd rather use one of those instead.

## 5. Pointing the Android app at your hosted backend

Once deployed, edit `local.properties`:
```
USE_BACKEND_PROXY=true
BACKEND_BASE_URL=https://your-app.onrender.com/
```
(No quotes around `true`/`false` — it's injected as a raw boolean, not a string.)
Rebuild the app. From this point, `OPENAI_API_KEY` in `local.properties`
can be left blank — the backend holds the real key now, not the app.
See `docs/ARCHITECTURE.md` for a diagram of this switch.

## 6. Building a debug APK (for testing on a real device)

**Command line:**
```bash
./scripts/build-debug-apk.sh
```
This runs `./gradlew assembleDebug` and tells you where the APK landed
(`app/build/outputs/apk/debug/app-debug.apk`). Install it on a connected
device or emulator:
```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

**Android Studio (no terminal needed):** Build → Build Bundle(s) / APK(s)
→ Build APK(s). Android Studio shows a notification with a "locate" link
to the resulting file once it finishes.

Share a debug APK for testers by uploading it somewhere they can
download it from (a GitHub Release attached to this repo, Google Drive,
Firebase App Distribution) — a debug APK installs fine as long as the
tester enables "install from unknown sources" for whichever app they
downloaded it through.

## 7. Release build & signing (needed before Google Play)

Google Play requires a **signed App Bundle (.aab)**, not a debug APK.

**Generate a keystore once** (keep the resulting file and passwords
somewhere safe and backed up — losing them means you can never publish
an update to the same Play Store listing again, with no way to recover):
```bash
keytool -genkey -v -keystore my-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias biomate
```
It'll ask for passwords and some identity details (name, org, etc.) — answer them, they're not security-sensitive.

**Configure signing:**
```bash
cp signing.properties.example signing.properties
```
Edit `signing.properties` with the keystore path and the passwords you
just set. This file is gitignored — never commit it.

**Build the signed bundle:**
```bash
./scripts/build-release-aab.sh
```
Output: `app/build/outputs/bundle/release/app-release.aab` — this is
the exact file you upload to Google Play Console.

## 8. Publishing to Google Play (overview — this part needs your own account)

This step needs a Google Play Developer account (one-time registration
fee, your own Google account) — nothing here can do that part for you.
Broad shape of it: create an app in Play Console, fill in the store
listing (description, screenshots, privacy policy URL, content rating
questionnaire), upload the `.aab` from step 7 to a testing or production
track, and submit for review. Google's own Play Console help center has
the current, authoritative walkthrough since this process changes over
time.

**Faster alternative for classroom/pilot use**, skipping Play Store
entirely: attach the debug or release APK to a GitHub Release on this
repo, or use Firebase App Distribution — either lets testers install
directly from a link, no store review wait.

## 9. iOS

See `ios/README.md` — it's a starter scaffold (Home/Simulate/Translate +
shared backend networking), not a full port of every Android feature.
Setup steps for opening it in Xcode are in that file.

## 10. Device/compatibility testing checklist

The Compose UI here is built with `fillMaxWidth()`/`weight()`-based
responsive layouts throughout rather than fixed pixel widths (checked —
no hardcoded dp widths that would overflow a narrow screen), and the
accessibility text-scale setting (Settings tab) stacks with whatever
system font-size setting a device already has. Worth manually checking
on:
- A small phone (e.g. a 5.5" 1080p device) and a large one (6.7"+)
- A tablet, in both orientations (the app doesn't currently have a
  tablet-specific layout — it'll run, just not use the extra width specially)
- Android's smallest actively-supported OS version this app targets
  (`minSdk = 24`, i.e. Android 7.0) alongside the newest available to
  you, since `targetSdk = 34` behavior can differ across that range
- With a screen reader (TalkBack) turned on, given the accessibility
  work already built in
- Fully offline (airplane mode), to confirm the offline-cache/queue
  behavior described in the main README

---

Questions about any specific piece — architecture, a particular
feature's scope, what's deferred and why — are answered in more depth in
the root `README.md` and `docs/ARCHITECTURE.md`.
