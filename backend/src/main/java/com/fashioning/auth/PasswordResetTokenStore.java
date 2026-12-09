package com.fashioning.auth;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Data access for password_reset_tokens. Only SHA-256 hashes are stored. */
@Repository
public class PasswordResetTokenStore {

    private final JdbcTemplate jdbc;

    public PasswordResetTokenStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void create(UUID userId, String tokenHash, Instant expiresAt) {
        jdbc.update("INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
                userId, tokenHash, Timestamp.from(expiresAt));
    }

    /** Marks every unused token of the user as used, so only the newest link works. */
    public void invalidateAllForUser(UUID userId) {
        jdbc.update("UPDATE password_reset_tokens SET used_at = now() WHERE user_id = ? AND used_at IS NULL", userId);
    }

    /**
     * Atomically marks a valid (unused, unexpired) token as used and returns its user.
     * Empty when the token is unknown, expired or already used.
     */
    public Optional<UUID> consume(String tokenHash) {
        return jdbc.query("""
                UPDATE password_reset_tokens SET used_at = now()
                WHERE token_hash = ? AND used_at IS NULL AND expires_at > now()
                RETURNING user_id
                """, (rs, n) -> rs.getObject("user_id", UUID.class), tokenHash).stream().findFirst();
    }
}
