# Runbook — Rollback

Learner data lives on devices, so rollback never loses user data. Bash on the server.

```bash
cd /opt/biomate
git fetch --tags && git checkout <previous-good-tag>
(cd web && npm ci && npm run build)
(cd backend && npm ci --omit=dev)
sudo systemctl restart biomate      # or redeploy the previous release on the PaaS
curl -fsS https://<host>/health
```
- Clients pick up the old build on next load: `sw.js` and `index.html` are served `no-cache`, and the service worker uses `skipWaiting` + `clientsClaim`.
- If an IndexedDB schema version was bumped in the bad release, do **not** roll back the web build below that version (browsers refuse to open a DB at a lower version) — ship a fix forward instead.
- Emergency AI shutoff without a rollback: unset `OPENAI_API_KEY` and restart → all AI routes return 503 `ai_not_configured`; the rest of the app keeps working.
