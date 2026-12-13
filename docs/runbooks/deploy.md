# Runbook — Deploy

Target: one Linux host (e.g. Ubuntu 24.04 VM) or a Node PaaS, behind HTTPS. Commands are **Bash on the server**.

## Prerequisites
- Node 22 LTS, git. HTTPS terminator (Caddy/nginx or the PaaS). Service workers require HTTPS.
- Secrets in the host's secret store or a root-owned `backend/.env` (mode 600): `OPENAI_API_KEY` (new, rotated key — D3), optional `KHAYA_API_KEY`, `YOUTUBE_API_KEY`. See `backend/.env.example`.
- OpenAI project monthly budget limit set (D8).

## Steps
```bash
git clone https://github.com/mhiskall282/biomate-app.git && cd biomate-app
git checkout <release-tag-or-commit>
(cd web && npm ci && npm run build)
(cd backend && npm ci --omit=dev)
# behind a reverse proxy:
export TRUST_PROXY=1 WEB_DIST_DIR=../web/dist PORT=3000
cd backend && node src/server.js     # use systemd/PaaS process manager in production
```
**Network:** with `TRUST_PROXY=1` the per-IP rate limit trusts one `X-Forwarded-For` hop. Port 3000 must therefore be reachable **only from the proxy** (bind to localhost or block it in UFW / the security group). Otherwise a client can spoof its IP and bypass rate limits.

systemd sketch: `ExecStart=/usr/bin/node src/server.js`, `WorkingDirectory=/opt/biomate/backend`, `EnvironmentFile=/opt/biomate/backend/.env`, `User=biomate`, `Restart=on-failure`.

## Verify (smoke test)
```bash
curl -fsS https://<host>/health            # expect "features":{"ai":true,...} for configured providers
curl -fsS -X POST https://<host>/v1/tutor -H 'content-type: application/json' -d '{"question":"What is osmosis?"}'
curl -sI https://<host>/ | grep -i content-security-policy
```
Then in a phone browser: open the site, complete one quiz, go offline (airplane mode), reload — app and labs must still work.

## Undo
See `rollback.md`.
