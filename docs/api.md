# API

Base path: `/api/v1`. JSON in and out. Protected endpoints need `Authorization: Bearer <accessToken>`.

| Method | Path                    | Access         | What it does |
|--------|-------------------------|----------------|--------------|
| GET    | `/health`               | public         | 200 `{"status":"UP","database":"UP"}`, or 503 if the database is down |
| POST   | `/auth/register`        | public         | Create an account and log in. 201 |
| POST   | `/auth/login`           | public         | Log in. 200 |
| POST   | `/auth/refresh`         | refresh cookie | New access token and a rotated cookie. 200 |
| POST   | `/auth/logout`          | refresh cookie | End this session and clear the cookie. 204 |
| POST   | `/auth/forgot-password` | public         | Email a reset link if the account exists. Always 202 |
| POST   | `/auth/reset-password`  | public         | Set a new password with the emailed token. 204 |
| GET    | `/auth/me`              | bearer token   | The current user. 200 |

## Request bodies

```json
// register
{ "email": "ada@example.com", "password": "at-least-8-chars", "displayName": "Ada" }
// login
{ "email": "ada@example.com", "password": "..." }
// forgot-password
{ "email": "ada@example.com" }
// reset-password
{ "token": "<from the email link>", "newPassword": "at-least-8-chars" }
```

Register, login and refresh return:
```json
{ "accessToken": "eyJ...", "tokenType": "Bearer", "expiresIn": 900,
  "user": { "id": "uuid", "email": "ada@example.com", "displayName": "Ada", "role": "USER", "createdAt": "..." } }
```

## Error format (every error, including 401/403 from security)

```json
{ "status": 400, "error": "Bad Request", "code": "VALIDATION_FAILED", "message": "Some fields are invalid.",
  "path": "/api/v1/auth/register", "timestamp": "2026-12-15T06:00:00Z",
  "fieldErrors": [{ "field": "email", "message": "Email must be a valid email address." }] }
```

| Status | `code` | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | invalid fields (listed in `fieldErrors`) |
| 400 | `MALFORMED_REQUEST` | missing or broken JSON |
| 400 | `INVALID_RESET_TOKEN` | the reset link is wrong, expired or already used |
| 401 | `UNAUTHORIZED` | missing, invalid or expired access token |
| 401 | `INVALID_CREDENTIALS` | wrong email or password |
| 401 | `INVALID_REFRESH_TOKEN` | refresh cookie missing, expired, revoked or reused |
| 403 | `FORBIDDEN` | logged in but not allowed |
| 404 | `NOT_FOUND` | no such endpoint |
| 409 | `EMAIL_TAKEN` | email already registered |
| 429 | `TOO_MANY_LOGIN_ATTEMPTS` | 10 failed logins from this address; wait for the `Retry-After` seconds |
| 500 | `INTERNAL_ERROR` | unexpected error (details only in the server log) |
