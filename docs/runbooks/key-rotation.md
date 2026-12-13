# Runbook — API key rotation

Use on schedule (every 90 days), on staff change, or immediately on suspected exposure.

1. **Create** a new key in the provider dashboard (OpenAI: a project key scoped to the BioMate project, with a monthly budget).
2. **Install** it in the host secret store / `backend/.env` (never in git, chat, tickets or `web/`).
3. **Restart** the backend and verify `curl https://<host>/health` shows the feature `true`, and one real `/v1/tutor` call succeeds.
4. **Revoke** the old key in the dashboard. Confirm calls still succeed.
5. **Check** provider usage for unexpected spend during the exposure window.

## Outstanding (D3)
A real OpenAI project key was found in plain text in `backend/.env.txt` (gitignored, never committed). The owner must revoke it in the OpenAI dashboard, then delete the file locally. Until then, treat that key as compromised.
