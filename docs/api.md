# API

Base path: `/api/v1`. JSON in and out. Protected endpoints need `Authorization: Bearer <accessToken>`.

| Method | Path              | Auth          | What it does |
|--------|-------------------|---------------|--------------|
| GET    | `/health`         | public        | 200 `{"status":"UP","database":"UP"}`, or 503 if the DB is down |
| POST   | `/auth/register`  | public        | Create account and log in. 201 |
| POST   | `/auth/login`     | public        | Log in. 200 |
| POST   | `/auth/refresh`   | refresh cookie| New access token + rotated cookie. 200 |
| POST   | `/auth/logout`    | refresh cookie| Revoke the session, clear cookie. 204 |
| GET    | `/auth/me`        | bearer token  | Current user. 200 |

## Bodies

`POST /auth/register`
```json
{ "email": "ada@example.com", "password": "at-least-8-chars", "displayName": "Ada" }
```
Rules: valid email (max 254), password 8–72 characters, name 1–100 characters. Emails are stored lower-case.

`POST /auth/login`
```json
{ "email": "ada@example.com", "password": "..." }
```

Register, login and refresh return:
```json
{
  "accessToken": "eyJ...",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": { "id": "uuid", "email": "ada@example.com", "displayName": "Ada", "role": "USER", "createdAt": "..." }
}
```
and set the `refresh_token` cookie. `GET /auth/me` returns the `user` object.

## Error format (every error, including 401/403 from security)

```json
{
  "status": 400,
  "error": "Bad Request",
  "code": "VALIDATION_FAILED",
  "message": "Some fields are invalid.",
  "path": "/api/v1/auth/register",
  "timestamp": "2026-12-08T06:00:00Z",
  "fieldErrors": [{ "field": "email", "message": "Email must be a valid email address." }]
}
```

| Status | `code`                     | When |
|--------|----------------------------|------|
| 400    | `VALIDATION_FAILED`        | invalid fields (`fieldErrors` lists them) |
| 400    | `MALFORMED_REQUEST`        | missing or broken JSON |
| 401    | `UNAUTHORIZED`             | missing/invalid/expired access token |
| 401    | `INVALID_CREDENTIALS`      | wrong email or password |
| 401    | `INVALID_REFRESH_TOKEN`    | refresh cookie missing, expired, revoked or reused |
| 403    | `FORBIDDEN`                | logged in but not allowed |
| 404    | `NOT_FOUND`                | no such endpoint (for logged-in requests) |
| 409    | `EMAIL_TAKEN`              | email already registered |
| 429    | `TOO_MANY_LOGIN_ATTEMPTS`  | 5 failed logins for this IP + email in 15 minutes; see `Retry-After` header (seconds) |
| 500    | `INTERNAL_ERROR`           | unexpected server error (details only in server log) |
