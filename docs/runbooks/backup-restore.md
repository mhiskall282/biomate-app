# Runbook: backup and restore

Backups contain personal data about minors. Encrypt them, restrict access, and delete them on a schedule you state in the privacy notice ([PRIVACY.md](../PRIVACY.md)).

## PostgreSQL (`DATABASE_URL`) — recommended for production

Backup (Bash on the server; read-only for the database):

```bash
pg_dump --format=custom --no-owner "$DATABASE_URL" > "/var/backups/biomate/biomate-$(date +%F).dump"
```

Restore into an empty database (changes state: replaces data, so stop the service first):

```bash
sudo systemctl stop biomate
pg_restore --clean --if-exists --no-owner --dbname "$DATABASE_URL" /var/backups/biomate/biomate-YYYY-MM-DD.dump
sudo systemctl start biomate
curl -s http://127.0.0.1:3000/health
```

Managed databases (for example Amazon RDS) also offer automated snapshots and point-in-time recovery; enable them and test a restore.

## The encryption key: back it up separately

API keys saved in Admin → Integrations are encrypted with `SETTINGS_ENCRYPTION_KEY`, or with `DATA_DIR/settings-encryption.key` on a development PGlite install. Store a copy of it in your password manager or secret store, **not** next to the database backups. Without it, a restored database works, but each provider key has to be pasted again.

## Embedded PGlite (`DATA_DIR`)

The data directory is a set of files. Copy it only while the service is stopped:

```bash
sudo systemctl stop biomate
sudo tar -czf "/var/backups/biomate/data-$(date +%F).tgz" -C /opt/biomate/backend data
sudo systemctl start biomate
```

Restore: stop the service, move the current `data` aside (don't delete it until the restore is verified), extract the archive, start, check `/health`, sign in.

## Test your restore

At least once a term, restore the latest backup on a spare machine, start BioMate against it and sign in as an admin. A backup you have never restored isn't a backup yet.

## Moving from PGlite to PostgreSQL

Both use the same SQL schema, but there is no automated migration tool yet (not built or tested). Today the supported route is to start on PostgreSQL, or to recreate the accounts on the new server; learners' progress then syncs back from their devices the next time they sign in.
