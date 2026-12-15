# Database migration guide

PostgreSQL 17. The code reads and writes data with Spring `JdbcTemplate` in small "store" classes (`UserStore`, `RefreshTokenStore`, `LoginSessionStore`, `PasswordResetTokenStore`, `FailedLoginStore`). No JPA.

## Rules
1. Migrations live in `backend/src/main/resources/db/migration/`.
2. Name: `V<next number>__<what_it_does>.sql`, for example `V3__add_products.sql`.
3. **Never edit a migration that has already run** (locally, in tests or anywhere else). Flyway checks each file's checksum and refuses to start if one changed. To change something, add a new migration.
4. Put rules in the database too (NOT NULL, UNIQUE, CHECK, foreign keys) as well as in Java validation.
5. They run automatically when the backend starts, and in every backend test run.

## Add a migration
1. Create the next `V…` file with plain SQL.
2. Run `cd backend; .\mvnw.cmd test`. The tests apply every migration to a fresh database.
3. Start the backend. Flyway applies the new file to your local database.
4. Commit the file.

## Current schema
| Migration | What it creates |
|---|---|
| V1 | `users`, `refresh_tokens`, `failed_logins` |
| V2 | `login_sessions`, `password_reset_tokens`, `refresh_tokens.session_id`, and CHECK constraints (lower-case email, name not blank, role format, expiry after creation) |

**users**: id (uuid), email (unique ignoring case, stored lower-case), password_hash (BCrypt), display_name, role (`USER`/`ADMIN`, see the Java `Role` enum), created_at, updated_at.
**login_sessions**: one per logged-in browser: user, IP, user agent, created/last used, revoked.
**refresh_tokens**: SHA-256 hash, session, expiry, revoked_at, replaced_by (rotation and theft detection).
**password_reset_tokens**: SHA-256 hash, expiry (30 min), used_at.
**failed_logins**: IP, email, time. Used for the login limit.

An hourly `@Scheduled` job (`AuthCleanupJob`) deletes expired tokens, old sessions and old failed logins.

## Look at the data

```powershell
docker exec -it fashioning-postgres psql -U fashioning -d fashioning
```
Inside psql: `\dt` lists tables, `SELECT * FROM flyway_schema_history;` shows the applied migrations, `\q` quits.

## Delete a test account

Deleting a user also deletes their sessions and tokens (ON DELETE CASCADE):
```powershell
docker exec fashioning-postgres psql -U fashioning -d fashioning -c "DELETE FROM users WHERE email = 'someone@example.test';"
```
