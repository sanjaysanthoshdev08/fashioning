-- V1: users, refresh tokens and failed-login tracking.
-- Never edit this file after it has been applied; add a new migration instead.

CREATE TABLE users (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(254) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    display_name  VARCHAR(100) NOT NULL,
    -- Valid values live in the Java Role enum, so new roles need no schema change.
    role          VARCHAR(30)  NOT NULL DEFAULT 'USER',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Emails are stored lower-cased; this index also guards against case variants.
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));

CREATE TABLE refresh_tokens (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- SHA-256 (hex) of the token; the raw token only ever exists in the browser cookie.
    token_hash  CHAR(64)    NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at  TIMESTAMPTZ,
    -- Set when the token was rotated; presenting a rotated token again means it was stolen.
    replaced_by UUID        REFERENCES refresh_tokens (id) ON DELETE SET NULL
);

CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens (user_id);

CREATE TABLE failed_logins (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ip_address   VARCHAR(64)  NOT NULL,
    email        VARCHAR(254) NOT NULL,
    attempted_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX failed_logins_lookup_idx ON failed_logins (ip_address, email, attempted_at);
