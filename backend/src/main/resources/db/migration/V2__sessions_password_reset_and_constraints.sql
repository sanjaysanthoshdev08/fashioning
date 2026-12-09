-- V2: login sessions, password reset tokens, and stricter database constraints.
-- Never edit this file after it has been applied; add a new migration instead.

-- One row per logged-in device/browser. Refresh tokens belong to a session.
CREATE TABLE login_sessions (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    ip_address   VARCHAR(64),
    user_agent   VARCHAR(512),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_used_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    revoked_at   TIMESTAMPTZ,
    CONSTRAINT login_sessions_last_used_check CHECK (last_used_at >= created_at)
);

CREATE INDEX login_sessions_user_id_idx ON login_sessions (user_id);

-- Tokens issued before V2 have no session; they keep working until they expire.
ALTER TABLE refresh_tokens
    ADD COLUMN session_id UUID REFERENCES login_sessions (id) ON DELETE CASCADE,
    ADD CONSTRAINT refresh_tokens_expiry_check CHECK (expires_at > created_at);

CREATE INDEX refresh_tokens_session_id_idx ON refresh_tokens (session_id);

CREATE TABLE password_reset_tokens (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- SHA-256 (hex) of the token; the raw token only exists in the emailed link.
    token_hash CHAR(64)    NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT password_reset_tokens_expiry_check CHECK (expires_at > created_at)
);

CREATE INDEX password_reset_tokens_user_id_idx ON password_reset_tokens (user_id);

-- Database-level guards that mirror the validation in the Java code.
ALTER TABLE users
    ADD CONSTRAINT users_email_lowercase_check CHECK (email = lower(email)),
    ADD CONSTRAINT users_email_format_check CHECK (position('@' IN email) > 1),
    ADD CONSTRAINT users_display_name_check CHECK (length(btrim(display_name)) > 0),
    ADD CONSTRAINT users_role_format_check CHECK (role ~ '^[A-Z][A-Z_]*$');

-- The login limit is now counted per IP address.
CREATE INDEX failed_logins_ip_idx ON failed_logins (ip_address, attempted_at);
