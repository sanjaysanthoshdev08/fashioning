# How authentication works

## Two tokens

| Token          | Lifetime   | Where it lives                                   | Used for |
|----------------|------------|--------------------------------------------------|----------|
| Access token   | 15 minutes | JavaScript memory only (never localStorage)      | `Authorization: Bearer ...` on API calls |
| Refresh token  | 14 days    | `refresh_token` cookie: httpOnly, SameSite=Strict, path `/api/v1/auth` | getting a new access token |

- The access token is a JWT signed with HMAC-SHA256 (`JWT_SECRET`), made and checked with Spring Security's built-in Nimbus support. It holds the user id (`sub`) and `roles` (e.g. `["USER"]`), which become `ROLE_USER` in Spring.
- The refresh token is a random value. The database stores only its SHA-256 hash.
- Passwords are hashed with BCrypt.

## Flows

1. **Register / login** → access token in the response body, refresh token in the cookie.
2. **API call gets 401** → the frontend calls `/auth/refresh` once, then retries. If several calls fail at the same time, they share one refresh (`frontend/src/lib/api.ts`).
3. **Refresh** → the old refresh token is marked as replaced and a new one is set (rotation).
4. **Page reload** → the access token is gone (memory), so the app calls `/auth/refresh` on start to restore the session.
5. **Logout** → the refresh token is revoked and the cookie cleared.

## Theft protection

If a refresh token that was already rotated is used again, someone may have copied it. The backend then **revokes every session of that user**, who must log in again on all devices.

Known trade-off: two browser tabs refreshing at the exact same moment can trigger this too. The frontend avoids it within one tab.

## Failed-login limit

5 failed logins for the same IP + email within 15 minutes → `429` with `Retry-After`. Failures are kept in the `failed_logins` table; a successful login clears them. Even the right password is refused while blocked. Settings: `app.login-rate-limit` in `application.yml`.

The IP is the direct client address. Behind a reverse proxy later, configure forwarded headers so the real client IP is used.

## Roles

`Role` enum in `backend/src/main/java/com/fashioning/user/Role.java` (`USER`, `ADMIN`). New users get `USER`. To add a role, add it to the enum. Protect endpoints with e.g. `@PreAuthorize("hasRole('ADMIN')")`.

## CSRF and CORS

- CSRF protection is off because API calls use bearer tokens; the only cookie is SameSite=Strict and limited to `/api/v1/auth`.
- CORS allows `CORS_ALLOWED_ORIGINS` (default `http://localhost:5175`) with credentials. In development the Vite proxy makes calls same-origin anyway.
