# Runbook: deploy

Target: one Linux host (for example Ubuntu 24.04 on a VM or EC2) or a Node PaaS, behind HTTPS. Commands are **Bash on the server**.

## Prerequisites

- Node 22 LTS and git. An HTTPS terminator (Caddy, nginx or the PaaS). Service workers and Secure cookies require HTTPS.
- PostgreSQL 15+ (recommended; managed or local) with a dedicated database and a least-privilege user that owns it. Without `DATABASE_URL`, BioMate uses embedded PGlite in `DATA_DIR` (fine for one small school; one process only).
- Secrets in the host's secret store or a root-owned `backend/.env` (mode 600). See `backend/.env.example` for every variable:
  - `OPENAI_API_KEY` (a project key with a monthly budget limit set in the OpenAI dashboard), `OPENAI_MODEL` (default `gpt-6-luna`)
  - optional `KHAYA_API_KEY`, `YOUTUBE_API_KEY`
  - `DATABASE_URL` or `DATA_DIR`
  - `NODE_ENV=production`, `TRUST_PROXY=1`, `PUBLIC_ORIGIN=https://<host>`

## First install

```bash
sudo useradd --system --home /opt/biomate --shell /usr/sbin/nologin biomate
sudo git clone https://github.com/mhiskall282/biomate-app.git /opt/biomate && cd /opt/biomate
sudo git checkout <release-tag-or-commit>
(cd web && sudo npm ci && sudo npm run build)
(cd backend && sudo npm ci --omit=dev)
sudo install -m 600 -o biomate -g biomate backend/.env.example backend/.env   # then edit the values
# Required: SETTINGS_ENCRYPTION_KEY (encrypts API keys saved in Admin > Integrations). Generate:
#   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
# Provider keys can then be added in the admin dashboard instead of .env.
sudo chown -R biomate:biomate /opt/biomate
```

`/etc/systemd/system/biomate.service`:

```ini
[Unit]
Description=BioMate API and PWA
After=network-online.target postgresql.service

[Service]
User=biomate
WorkingDirectory=/opt/biomate/backend
EnvironmentFile=/opt/biomate/backend/.env
Environment=WEB_DIST_DIR=/opt/biomate/web/dist PORT=3000
ExecStart=/usr/bin/node src/server.js
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/opt/biomate/backend/data
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now biomate
sudo -u biomate npm --prefix /opt/biomate/backend run create-admin -- <admin-username>   # stop the service first if using PGlite
```

Migrations run automatically at start-up.

**Network:** with `TRUST_PROXY=1` the per-IP rate limits trust one `X-Forwarded-For` hop, so port 3000 must be reachable **only from the proxy** (bind to localhost or block it in UFW or the security group). Otherwise a client can spoof its IP and bypass rate limits.

## Updating

```bash
cd /opt/biomate && sudo -u biomate git fetch && sudo -u biomate git checkout <new-tag>
(cd web && sudo -u biomate npm ci && sudo -u biomate npm run build)
(cd backend && sudo -u biomate npm ci --omit=dev)
# take a database backup first (backup-restore.md), then:
sudo systemctl restart biomate
```

## Verify (smoke test)

```bash
curl -fsS https://<host>/health                    # "status":"ok","database":"ok", features for configured providers
curl -fsS https://<host>/v1/system/status          # apiVersion, registrationOpen
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://<host>/v1/tutor -H 'content-type: application/json' -d '{"question":"x"}'   # 401 (sign-in required)
curl -sI https://<host>/ | grep -iE 'content-security-policy|strict-transport'
```

Then on a phone: sign in as a learner, ask the tutor one question, complete one quiz, sign out. Go offline (airplane mode), reload: topics and labs must still work.

## Undo

See [rollback.md](rollback.md). Restore the database backup only if the new release ran a migration that you need to reverse.
