# Fashioning

Starting foundation for the Fashioning web product: secure accounts, a protected dashboard and a clean layout. Product features come next.

| Part     | Tech                                                                 | Local address                 |
|----------|----------------------------------------------------------------------|-------------------------------|
| Frontend | React + TypeScript, Vite, React Router, Tailwind CSS v4              | http://localhost:5175         |
| Backend  | Java 21, Spring Boot 4.2, Spring Security (JWT), Spring JDBC, Flyway | http://localhost:8082/api/v1  |
| Database | PostgreSQL 17 in Docker (`fashioning-postgres`)                      | localhost:5434                |

## Quick start (Windows PowerShell)

```powershell
node scripts/generate-secrets.mjs --write   # once: creates .env with strong secrets
docker compose up -d                        # start PostgreSQL
cd backend; .\mvnw.cmd spring-boot:run      # terminal 1: backend
cd frontend; npm.cmd install; npm.cmd run dev   # terminal 2: frontend
```

Then open http://localhost:5175.

## Guides

- [docs/setup.md](docs/setup.md) – install, run, test
- [docs/api.md](docs/api.md) – endpoints and error format
- [docs/auth.md](docs/auth.md) – how login, tokens and refresh work
- [docs/database.md](docs/database.md) – schema and migrations

## Folders

```
backend/   Spring Boot API
frontend/  React app
docs/      guides
scripts/   generate-secrets.mjs
```
