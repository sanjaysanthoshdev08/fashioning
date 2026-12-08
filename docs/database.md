# Database

PostgreSQL 17, run locally by `docker-compose.yml` (container `fashioning-postgres`, volume `fashioning-pgdata`, port 5434).
Access from code uses Spring `JdbcTemplate` with plain SQL (see the `*Repository` classes).

## Migrations (Flyway)

- Files: `backend/src/main/resources/db/migration/V<number>__<description>.sql`
- They run automatically when the backend starts.
- **Never edit a migration that has been applied.** Add a new one, e.g. `V2__add_products.sql`.

## Tables (V1)

**users**
| column         | type         | notes |
|----------------|--------------|-------|
| id             | uuid PK      | `gen_random_uuid()` |
| email          | varchar(254) | stored lower-case; unique on `lower(email)` |
| password_hash  | varchar(100) | BCrypt |
| display_name   | varchar(100) | |
| role           | varchar(30)  | `USER` or `ADMIN` (checked in Java) |
| created_at / updated_at | timestamptz | |

**refresh_tokens**
| column      | type        | notes |
|-------------|-------------|-------|
| id          | uuid PK     | |
| user_id     | uuid FK     | deleted with the user |
| token_hash  | char(64)    | SHA-256 of the cookie value, unique |
| expires_at  | timestamptz | |
| revoked_at  | timestamptz | set on logout, rotation or theft response |
| replaced_by | uuid        | set on rotation; reuse of such a token = theft |

**failed_logins**
| column       | type        | notes |
|--------------|-------------|-------|
| ip_address   | varchar(64) | |
| email        | varchar(254)| |
| attempted_at | timestamptz | rows older than the window are deleted |

## Connect with psql

```powershell
docker exec -it fashioning-postgres psql -U fashioning -d fashioning
```
