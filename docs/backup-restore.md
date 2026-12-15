# Backup and restore guide

All important data is in PostgreSQL. The commands below are for the local `fashioning-postgres` container. On a server, use the same commands with that server's container name, or your hosting provider's backup tool.

## Make a backup

```powershell
New-Item -ItemType Directory -Force backups | Out-Null
docker exec fashioning-postgres pg_dump -U fashioning -d fashioning -Fc -f /tmp/fashioning.dump
docker cp fashioning-postgres:/tmp/fashioning.dump "backups/fashioning-$(Get-Date -Format yyyyMMdd-HHmm).dump"
```

- `-Fc` is PostgreSQL's compressed "custom" format, needed by `pg_restore`.
- `backups/` is git-ignored: backups contain personal data and password hashes. Store copies somewhere safe and private, not only on this computer.

## Restore a backup

> This **replaces** the current data. Stop the backend first.

```powershell
docker cp backups/<file>.dump fashioning-postgres:/tmp/restore.dump
docker exec fashioning-postgres pg_restore -U fashioning -d fashioning --clean --if-exists --no-owner /tmp/restore.dump
```

Then start the backend. Flyway sees the restored migration history and adds any newer migrations.

## Test that a backup works
Restore it into a separate, throwaway database. Your real data stays untouched:
```powershell
docker exec fashioning-postgres createdb -U fashioning restore_check
docker exec fashioning-postgres pg_restore -U fashioning -d restore_check --no-owner /tmp/fashioning.dump
docker exec fashioning-postgres psql -U fashioning -d restore_check -c "SELECT count(*) FROM users;"
docker exec fashioning-postgres dropdb -U fashioning restore_check
```

## Good habits
- Back up before every deployment and before risky migrations.
- Keep daily backups for at least 7 days and weekly ones for a month.
- Test a restore at least once a month. An untested backup may not work.
- The Docker volume `fashioning-pgdata` holds the local data. `docker compose down -v` deletes it, so only do that when you mean it.
