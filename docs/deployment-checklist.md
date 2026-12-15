# Deployment checklist

Deployment is a separate, later step. Nothing in this project deploys by itself. Use this list when you start it.

## Before
- [ ] All tests pass: `cd backend; .\mvnw.cmd test` and `cd frontend; npx ng test --watch=false`.
- [ ] Both images build: `docker compose --profile app build`.
- [ ] Real Privacy Policy and Terms texts replace the placeholders.
- [ ] Domain name and HTTPS certificate are ready.

## Secrets and settings (on the server, never in git)
- [ ] New `JWT_SECRET` and database password made for production (`node scripts/make-secrets.js`). Never reuse local ones.
- [ ] `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` point to the production database.
- [ ] `APP_BASE_URL` and `CORS_ALLOWED_ORIGINS` set to the real `https://` address.
- [ ] `COOKIE_SECURE=true`.
- [ ] SMTP set: `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `MAIL_FROM` (the sender domain verified at the mail provider, e.g. Brevo).
- [ ] The frontend container gets `BACKEND_URL` (the backend's internal address) and `NG_ALLOWED_HOSTS` (the real domain, e.g. `fashioning.com,www.fashioning.com`). Without it, Angular SSR answers 400 for that domain.

## Network
- [ ] Only the frontend (or a reverse proxy in front of it) is public, on HTTPS port 443.
- [ ] PostgreSQL is not reachable from the internet.
- [ ] Behind a reverse proxy: forwarded headers are set up so the login limit sees real client IPs.

## Data
- [ ] Automatic daily backups set up and **one restore tested** ([backup-restore.md](backup-restore.md)).
- [ ] Flyway runs on backend start. Back up first, then deploy.

## After
- [ ] `https://<domain>/api/v1/health` shows `UP`.
- [ ] Register, log in, reload, log out, and forgot password (a real email arrives) all work on the live site.
- [ ] Delete any test accounts.
- [ ] Logs are visible, and there is a plan to watch them.
