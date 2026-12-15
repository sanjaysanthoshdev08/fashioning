# How authentication works

## Tokens

| Token | Lifetime | Where it lives | Used for |
|---|---|---|---|
| Access token (JWT, HS256) | 15 min | browser memory only | `Authorization: Bearer` on API calls |
| Refresh token (random) | 14 days | `refresh_token` cookie: httpOnly, SameSite=Strict, path `/api/v1/auth`; the database keeps only its SHA-256 hash | getting a new access token |
| Password reset token (random) | 30 min, single use | the emailed link; the database keeps only its hash | `/auth/reset-password` |

- JWTs are made and checked by Spring Security's built-in Nimbus support (no third-party JWT library), signed with `JWT_SECRET`.
- Passwords are hashed with BCrypt.
- Each login creates a **login session** (browser, IP, user agent). Refresh tokens belong to a session, and logout ends that session.

## Flows

1. **Register / login:** access token in the response body, refresh token in the cookie, and a new login session.
2. **API call gets 401:** the Angular `authInterceptor` refreshes once and retries the call. Calls that fail at the same moment share one refresh.
3. **Refresh:** the old token is marked as replaced and a new one is set (rotation).
4. **Page reload:** the app calls `/auth/refresh` on start (`AuthService.ensureInitialized`) to restore the session.
5. **Logout:** that session and its tokens are revoked, and the cookie is cleared.
6. **Forgot password:** if the email exists, a single-use link is emailed. The answer is the same either way, so emails cannot be guessed. Requesting a new link cancels the old one.
7. **Reset password:** saves the new password, uses up the link, and logs the user out of every session.

## Theft protection
If an already-rotated refresh token is used again, it may have been copied. The backend then revokes **every session of that user**.
Known trade-off: two tabs refreshing at the exact same moment can trigger this too.

## Login limit
10 failed logins from one IP address within 15 minutes block that address for 5 minutes (`429` with `Retry-After`). One more failure after that blocks it again. A successful login clears the count. Settings are under `app.login-rate-limit` in `application.yml`.
Behind a reverse proxy later, configure forwarded headers so the real client IP is used.

## Roles
`Role` enum (`USER`, `ADMIN`); new users get `USER`. The JWT carries `roles`, which become `ROLE_USER` and so on in Spring. Protect endpoints with `@PreAuthorize("hasRole('ADMIN')")`. A role hierarchy can be added later with a Spring `RoleHierarchy` bean.

## Email
`SmtpEmailSender` is used when `SPRING_MAIL_HOST` is set (Brevo style: port 587 with STARTTLS). Otherwise `LoggingEmailSender` writes the email to the log.

## SSR and auth
Home, Privacy and Terms are prerendered. Login, register, the dashboard and the password pages render in the browser only (`app.routes.server.ts`), because the server never has the user's token.

## Later (optional)
"Sign in with Google": the frontend gets a Google ID token, and the backend verifies it with Google's public keys before creating or finding the user.
