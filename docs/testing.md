# Testing guide

## Backend: `mvn test`

```powershell
cd backend; .\mvnw.cmd test
```

- Needs Docker running. Testcontainers starts a throwaway PostgreSQL 17, runs all Flyway migrations, and removes it afterwards. Your local database is never touched.
- Emails are captured in memory by the test `CapturingEmailSender`, so the reset-link test needs no mail server.
- What is covered (`backend/src/test`):
  - register, duplicate email, input validation, malformed JSON
  - login, wrong password, unknown email, `me` with and without a token
  - login limit: 10 failures from one address give `429` and `Retry-After`; another address is unaffected; 9 failures are fine
  - refresh rotation, reuse detection (logs out all sessions), logout
  - forgot/reset password: the email link, the new password works, the old one fails, the link is single-use, unknown emails get the same answer
  - health endpoint, JSON 401 for protected paths, CORS

## Frontend: `ng test`

```powershell
cd frontend; npx ng test --watch=false
```

- Uses Vitest with jsdom, and Angular's `HttpTestingController` (no real server).
- What is covered (`frontend/src/app/**/*.spec.ts`):
  - **AuthService:** login, register, session restore on start, anonymous when the refresh fails, one shared refresh for concurrent callers, logout even if the server fails, forgot/reset requests
  - **authInterceptor:** adds the token only to `/api` calls, refreshes once on 401 and retries, one refresh for many parallel 401s, logs out when the refresh fails, does not refresh on other errors or on public auth calls
  - **Avatar:** first letter, upper case, accents

## Build checks

```powershell
cd frontend; npx ng build                       # production build + prerender
docker compose --profile app build              # both Docker images
```

## Manual check in the browser

1. Start everything (see [setup.md](setup.md)) and open http://localhost:5175.
2. Register, then check the dashboard and the first-letter circle.
3. Reload the page. You should stay logged in.
4. Log out, then open `/dashboard`. You should be sent to the login page.
5. Log in again. Try a wrong password once to see the error.
6. **Forgot password:** with no SMTP set, the reset link is printed in the backend log.
7. Delete any test accounts you made (see [database-migrations.md](database-migrations.md#delete-a-test-account)).
