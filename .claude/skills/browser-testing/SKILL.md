---
name: browser-testing
description: Use to verify BioMate UI in a real browser — mobile layout, offline behaviour, labs, console errors — beyond automated assertions, before declaring UI work done.
---
# Browser testing

1. `cd web && npm run build`.
2. Serve the production build: from `backend/`, `PORT=4173 WEB_DIST_DIR=../web/dist node src/server.js` (no keys → AI features show the "not switched on" message; expected). Track the process and stop it afterwards.
3. Open `http://localhost:4173` at 375–412 px wide (and desktop).
4. Walk: Welcome → Home → Topics → topic → quiz (stub or 503) → Labs → each lab (`/labs/<id>`) → Trials → Tutor → More → Translate → Identify → Glossary → Settings.
5. Each screen: no console errors, no cross-origin requests (except i.ytimg.com), no horizontal scroll, nav doesn't cover content, keyboard focus visible.
6. Settings → Extra large + High contrast → recheck two screens.
7. Offline: after one online load, go offline (DevTools/Playwright `context.setOffline(true)`), reload; shell, topics, labs, glossary must work; AI features disabled with explanation.
8. Screenshots for evidence: quick Playwright script with `page.screenshot`; delete temporary specs and images after.
9. Report what you observed; anything skipped = "not verified".
