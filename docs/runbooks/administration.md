# Runbook: administration

Shell examples are Bash on the server (Ubuntu). Run them in the `backend/` directory as the service user.

## Create the first administrator

There is no web page for this on purpose. If you use embedded PGlite (no `DATABASE_URL`), stop the service first, because only one process may open the data directory.

```bash
sudo systemctl stop biomate            # PGlite only
sudo -u biomate npm run create-admin -- head.teacher "Head Teacher"
sudo systemctl start biomate
```

The command prints a temporary password once. Sign in at `/sign-in`; BioMate makes you choose your own password (at least 15 characters). Running the command again for an existing username makes it an active admin and resets its password, which is how to recover a lost admin account.

**Containers and CI:** set `BOOTSTRAP_ADMIN_USERNAME` and `BOOTSTRAP_ADMIN_PASSWORD` for the first start only. The server creates that admin only while no admin exists, still forces a password change, and logs a warning. Remove the variables afterwards.

## Everyday tasks (in the app, Admin)

Full administrator guides: [docs/guides/admin/](../guides/admin/README.md). The tabs a person sees depend on their role's permissions.

| Task | Where |
|---|---|
| Add a learner / a class | Admin → Users → Add a user / Add a class (`username, Display Name` per line). Print the slips; passwords are shown once |
| Learner forgot their password | open the user → Reset password → give them the new temporary password |
| "Account locked" | open the user → Unlock (or wait 15 minutes) |
| Learner left the school | Disable account (keeps data) or Delete account (erases it) |
| Add staff (another super administrator, account manager, support…) | Admin → Users → Add a user → choose the role; or open a person → Role → Change role. See [roles and permissions](../guides/admin/roles-and-permissions.md) |
| Create or change a role | Admin → Roles & permissions: tick the permissions |
| Add, test or switch off an API key | Admin → Integrations ([step by step](../guides/admin/integrations.md)) |
| Turn self sign-up on/off, set the AI limit, audit retention | Admin → Settings |
| Investigate | Admin → Audit log (filter by event) |

Usernames: 3–32 characters, lowercase letters, numbers, `.`, `-`, `_`. Avoid full names or phone numbers; a class prefix works well (`shs2b.ama`).

## Emergency: sign everyone out

```bash
psql "$DATABASE_URL" -c 'DELETE FROM sessions;'
```

With embedded PGlite (no `DATABASE_URL`), stop the service, run the same statement through BioMate's own database adapter, then start again:

```bash
sudo systemctl stop biomate
sudo -u biomate node --input-type=module -e "import { openDatabase } from './src/db/index.js'; const db = await openDatabase({ dataDir: './data' }); await db.query('DELETE FROM sessions'); await db.close();"
sudo systemctl start biomate
```

## Verify

`curl -s http://127.0.0.1:3000/health` → `{"status":"ok","database":"ok",…}`. The server log shows `no administrator exists yet` until the first admin is created.
