# Runbook: API key rotation

Use on a schedule (every 90 days), when staff change, or immediately on suspected exposure.

1. **Create** a new key in the provider dashboard (OpenAI: a project key scoped to the BioMate project, with a monthly budget).
2. **Install** it, in one of two places:
   - **Admin dashboard (recommended):** Admin → Integrations → the provider → paste into **Replace API key** → **Test this key** → **Save key**. It takes effect at once, with no restart, and the change is audited. Guide: [guides/admin/integrations.md](../guides/admin/integrations.md).
   - **Environment:** the host secret store or `backend/.env`, then restart the backend. A key saved in the dashboard overrides the environment key.

   Never put a key in git, chat, tickets or `web/`.
3. **Verify:** **Test connection** in Admin → Integrations shows ✓, and `curl https://<host>/health` shows the feature as `true`. Sign in and ask the tutor one question.
4. **Revoke** the old key in the dashboard and confirm calls still succeed.
5. **Check** provider usage for unexpected spend during the exposure window.

## Rotating `SETTINGS_ENCRYPTION_KEY`

This key encrypts the provider keys saved in the dashboard. BioMate doesn't re-encrypt automatically. To rotate it:
1. Make sure you have access to each provider's dashboard, so you can create keys again.
2. Generate a new value: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Replace it in the secret store and restart.
3. Admin → Integrations now shows "Stored key cannot be read" for each saved key. Paste a fresh key for each provider, test, and save.
4. Revoke the old provider keys at each provider, and store the new encryption key in your backup location.

## Current OpenAI key (2026-12-13)

The key in the local `backend/.env.txt` was never committed or published (owner confirmation, 2026-12-13). With the owner's authorisation it was copied into the git-ignored `backend/.env` and is in use for development. Recommended:
- delete the duplicate `backend/.env.txt`;
- rotate the key before the first public deployment and give production its own project key with a budget limit;
- the OpenAI account currently has **no credit** (`credit_balance_exhausted`). Add credit in the OpenAI dashboard for AI answers to work.
