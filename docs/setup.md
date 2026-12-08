# Setup

## Needs

- Java 21, Node.js 22+ (tested with 24), Docker Desktop, Git.
- Maven is not needed: use the wrapper `backend\mvnw.cmd`.

> PowerShell blocks `npm`/`npx` scripts on this computer. Always type `npm.cmd` / `npx.cmd`.

## Ports (chosen to avoid other projects)

| Service    | Port |
|------------|------|
| PostgreSQL | 5434 |
| Backend    | 8082 |
| Frontend   | 5175 |

## First time

1. Create `.env` with strong secrets:
   ```powershell
   node scripts/generate-secrets.mjs --write
   ```
   (`--force` overwrites an existing `.env`. Do this only before the database is created, or the old DB password stops working.)
2. Start the database:
   ```powershell
   docker compose up -d
   ```
   The compose project, container (`fashioning-postgres`) and volume (`fashioning-pgdata`) all belong to this project only.
3. Start the backend (Flyway creates the tables automatically):
   ```powershell
   cd backend; .\mvnw.cmd spring-boot:run
   ```
   Check: http://localhost:8082/api/v1/health → `{"status":"UP","database":"UP"}`
4. Start the frontend in a second terminal:
   ```powershell
   cd frontend; npm.cmd install; npm.cmd run dev
   ```
   Open http://localhost:5175.

## Configuration

Only environment variables. The backend also reads the root `.env` file as a fallback for local development; real environment variables win.

| Variable               | Meaning                                         |
|------------------------|-------------------------------------------------|
| `DB_URL`               | JDBC URL, e.g. `jdbc:postgresql://localhost:5434/fashioning` |
| `DB_USERNAME` / `DB_PASSWORD` | database login                           |
| `JWT_SECRET`           | Base64 of at least 32 random bytes              |
| `SERVER_PORT`          | backend port (default 8082)                     |
| `CORS_ALLOWED_ORIGINS` | comma-separated browser origins (default `http://localhost:5175`) |
| `COOKIE_SECURE`        | `true` when served over HTTPS                   |
| `POSTGRES_*`           | used by `docker-compose.yml` for the container  |

The frontend calls `/api/...` on its own address; Vite forwards it to the backend (see `frontend/vite.config.ts`). To call another backend directly, set `VITE_API_BASE_URL`.

## Tests

```powershell
cd backend; .\mvnw.cmd test          # needs Docker running (Testcontainers starts a throwaway PostgreSQL)
cd frontend; npm.cmd test            # Vitest
cd frontend; npm.cmd run lint        # oxlint
cd frontend; npm.cmd run build       # type check + production build
```

## Useful commands

```powershell
docker compose stop          # stop the database (data is kept)
docker compose down          # remove the container (data is kept in the volume)
docker compose down -v       # also delete this project's data volume
```

## Local test account

Created while verifying the setup (local database only): `maya@fashioning.test` / `LocalTest-2026!`.

## Troubleshooting

- **Docker error mentioning `sailor-ingest.sock` or `engine.sock ... cannot be accessed by the system`:** quit Docker Desktop, rename `%LOCALAPPDATA%\Docker\run` and `%LOCALAPPDATA%\docker-secrets-engine` to `*.old`, start Docker again.
- **`invalid value for parameter "TimeZone"`:** the backend must run in UTC. `main()` and the Maven config already set this; if you start it another way, add `-Duser.timezone=UTC`.
- **Port already in use:** change the port in `.env` (`POSTGRES_PORT`, `SERVER_PORT`) and in `frontend/vite.config.ts`.
