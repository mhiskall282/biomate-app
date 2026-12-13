# Runbook: API key rotation

Use on a schedule (every 90 days), when staff change, or immediately on suspected exposure.

1. **Create** a new key in the provider dashboard (OpenAI: a project key scoped to the BioMate project, with a monthly budget).
2. **Install** it in the host secret store or `backend/.env` (never in git, chat, tickets or `web/`).
3. **Restart** the backend. Check that `curl https://<host>/health` shows the feature as `true`, then sign in and ask the tutor one question.
4. **Revoke** the old key in the dashboard and confirm calls still succeed.
5. **Check** provider usage for unexpected spend during the exposure window.

## Current OpenAI key (2026-12-13)

The key in the local `backend/.env.txt` was never committed or published (owner confirmation, 2026-12-13). With the owner's authorisation it was copied into the git-ignored `backend/.env` and is in use for development. Recommended:
- delete the duplicate `backend/.env.txt`;
- rotate the key before the first public deployment and give production its own project key with a budget limit;
- the OpenAI account currently has **no credit** (`credit_balance_exhausted`). Add credit in the OpenAI dashboard for AI answers to work.
