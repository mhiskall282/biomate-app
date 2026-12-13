# Runbook: rollback

Bash on the server. Since v1.1 the server stores accounts and synced progress, so a rollback must respect database migrations.

```bash
cd /opt/biomate
sudo -u biomate git fetch --tags && sudo -u biomate git checkout <previous-good-tag>
(cd web && sudo -u biomate npm ci && sudo -u biomate npm run build)
(cd backend && sudo -u biomate npm ci --omit=dev)
sudo systemctl restart biomate
curl -fsS https://<host>/health
```

- **Database migrations:** migrations only add (never edit). If the bad release added a migration, the previous code usually still runs against the newer schema. If it doesn't, restore the backup taken before the update ([backup-restore.md](backup-restore.md)). Changes made since that backup are lost on the server, but learners' devices push their progress again at their next sync.
- **IndexedDB:** if the bad release bumped the IndexedDB version, don't roll the web build back below it (browsers refuse to open a database at a lower version). Ship a fix forward instead.
- Clients pick up the old build on next load: `sw.js` and `index.html` are served `no-cache`, and the service worker uses `skipWaiting` + `clientsClaim`.
- **Emergency AI shutoff without a rollback:** unset `OPENAI_API_KEY` and restart, so all AI routes return 503 `ai_not_configured` while the rest keeps working. Or set Admin → Settings → AI requests per learner per day to 0 (no restart).
