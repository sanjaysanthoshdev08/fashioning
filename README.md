# Fashioning

Foundation for the Fashioning website: secure accounts, a protected dashboard and a clean, simple layout. The real design and features come later.

| Part     | Tech                                                                                   | Local address |
|----------|----------------------------------------------------------------------------------------|---------------|
| Frontend | Angular 22 (standalone components, signals, SSR), TypeScript, SCSS, Angular Router      | http://localhost:5175 |
| Backend  | Java 21, Spring Boot 4.2, Spring Security (JWT), Spring JDBC "store" classes, Bean Validation, Spring Mail, `@Scheduled` | http://localhost:8082/api/v1 |
| Database | PostgreSQL 17 + Flyway, in Docker (`fashioning-postgres`)                              | localhost:5434 |

## Quick start (Windows PowerShell)

```powershell
node scripts/make-secrets.js --write                 # once: creates .env with strong secrets
docker compose up -d                                 # start PostgreSQL
node scripts/run-backend.js                          # terminal 1: backend (uses .env)
cd frontend; npm.cmd install; npx ng serve           # terminal 2: frontend
```

Open http://localhost:5175.

## Folders

```
backend/    Spring Boot API (Dockerfile inside)
frontend/   Angular app with SSR (Dockerfile inside)
docs/       guides
scripts/    make-secrets.js
```

The Angular app lives in `/frontend` (not the repo root) so the frontend and backend each have their own folder, build file and Dockerfile.

## Guides

- [Setup](docs/setup.md): install, run, configure
- [Customer guide](docs/customer-guide.md): what a visitor can do
- [Testing guide](docs/testing.md)
- [Database migrations](docs/database-migrations.md)
- [Deployment checklist](docs/deployment-checklist.md)
- [Backup and restore](docs/backup-restore.md)
- [API](docs/api.md) and [Authentication](docs/auth.md)
