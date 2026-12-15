# Setup

## Needs

- Java 21, Node.js 22 or newer, Docker Desktop, Git.
- Maven is not needed: use `backend\mvnw.cmd`.

> PowerShell blocks npm scripts on this computer. Use `npx ...` / `npm.cmd ...` or `node ...` commands.

## Ports (chosen to avoid other projects)

| Service                      | Port |
|------------------------------|------|
| PostgreSQL                   | 5434 |
| Backend                      | 8082 |
| Frontend (`ng serve`)        | 5175 |
| Frontend container (Docker)  | 5176 |

## First time

1. Create `.env` with strong secrets:
   ```powershell
   node scripts/make-secrets.js --write
   ```
   If `.env` already exists and `.env.example` got new settings, run `node scripts/make-secrets.js --update`. It adds only the missing lines and keeps your secrets.
2. Start the database:
   ```powershell
   docker compose up -d
   ```
3. Start the backend (Flyway creates and updates the tables automatically):
   ```powershell
   node scripts/run-backend.js
   ```
   This uses Fashioning's own `.env` values, even when Windows has variables with the same names (for example `JWT_SECRET` or `SPRING_MAIL_HOST` from another project). This computer has such variables, so always start the backend this way. Plain `.\mvnw.cmd spring-boot:run` would pick up the other project's values.
   Check http://localhost:8082/api/v1/health. It should show `{"status":"UP","database":"UP"}`.
4. Start the frontend in a second terminal:
   ```powershell
   cd frontend; npm.cmd install; npx ng serve
   ```
   Open http://localhost:5175. `ng serve` forwards `/api` to the backend (`frontend/proxy.conf.json`).

## Everything in Docker (optional)

```powershell
docker compose --profile app up -d --build
```

This starts PostgreSQL, the backend (port 8082) and the frontend SSR server (http://localhost:5176). Stop the locally running backend first, because both use port 8082. This runs on your computer only and deploys nothing.

## Configuration

Settings come only from environment variables. The backend also reads the root `.env` file as a fallback for local development. Real environment variables always win.

| Variable | Meaning |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | database connection |
| `JWT_SECRET` | Base64 of at least 32 random bytes |
| `APP_BASE_URL` | public website address, used in email links |
| `CORS_ALLOWED_ORIGINS` | allowed browser origins (comma-separated) |
| `COOKIE_SECURE` | `true` when served over HTTPS |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` | SMTP server (e.g. Brevo `smtp-relay.brevo.com`, port 587) |
| `MAIL_FROM` | sender address of emails |
| `POSTGRES_*`, `BACKEND_PORT`, `FRONTEND_PORT` | used by `docker-compose.yml` |

**Email:** when `SPRING_MAIL_HOST` is empty, emails are not sent. They are written to the backend log, so password reset links can still be tested locally.

## Useful commands

```powershell
docker compose stop          # stop the containers (data is kept)
docker compose down          # remove the containers (data is kept in the volume)
```

## Troubleshooting

- **Emails try to use the wrong SMTP server, or logins look odd:** Windows variables from another project are being used. Start the backend with `node scripts/run-backend.js`. Docker containers are not affected, because they only get values from `.env`.
- **Docker error mentioning `sailor-ingest.sock` or `engine.sock ... cannot be accessed by the system`:** quit Docker Desktop, rename `%LOCALAPPDATA%\Docker\run` and `%LOCALAPPDATA%\docker-secrets-engine` to `*.old`, then start Docker again.
- **`invalid value for parameter "TimeZone"`:** the backend must run in UTC. This is already set in `main()`, the Maven config and the Dockerfile.
- **Port already in use:** change it in `.env`, and for `ng serve` also in `frontend/angular.json`.
