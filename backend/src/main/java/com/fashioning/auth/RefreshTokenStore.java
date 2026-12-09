package com.fashioning.auth;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** Data access for refresh_tokens. Only SHA-256 hashes are stored, never raw tokens. */
@Repository
public class RefreshTokenStore {

    public record StoredRefreshToken(
            UUID id, UUID userId, UUID sessionId, Instant expiresAt, Instant revokedAt, UUID replacedBy) {
    }

    private static final RowMapper<StoredRefreshToken> ROW_MAPPER = (rs, n) -> new StoredRefreshToken(
            rs.getObject("id", UUID.class),
            rs.getObject("user_id", UUID.class),
            rs.getObject("session_id", UUID.class),
            rs.getObject("expires_at", OffsetDateTime.class).toInstant(),
            toInstant(rs.getObject("revoked_at", OffsetDateTime.class)),
            rs.getObject("replaced_by", UUID.class));

    private final JdbcTemplate jdbc;

    public RefreshTokenStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public UUID create(UUID userId, UUID sessionId, String tokenHash, Instant expiresAt) {
        return jdbc.queryForObject("""
                INSERT INTO refresh_tokens (user_id, session_id, token_hash, expires_at)
                VALUES (?, ?, ?, ?) RETURNING id
                """, UUID.class, userId, sessionId, tokenHash, Timestamp.from(expiresAt));
    }

    public Optional<StoredRefreshToken> findByHash(String tokenHash) {
        return jdbc.query("""
                SELECT id, user_id, session_id, expires_at, revoked_at, replaced_by
                FROM refresh_tokens WHERE token_hash = ?
                """, ROW_MAPPER, tokenHash).stream().findFirst();
    }

    /** Locks the row so two concurrent refreshes with the same token cannot both succeed. */
    public Optional<StoredRefreshToken> findByHashForUpdate(String tokenHash) {
        return jdbc.query("""
                SELECT id, user_id, session_id, expires_at, revoked_at, replaced_by
                FROM refresh_tokens WHERE token_hash = ? FOR UPDATE
                """, ROW_MAPPER, tokenHash).stream().findFirst();
    }

    public void markRotated(UUID id, UUID replacedBy) {
        jdbc.update("UPDATE refresh_tokens SET revoked_at = now(), replaced_by = ? WHERE id = ?", replacedBy, id);
    }

    public void revoke(UUID id) {
        jdbc.update("UPDATE refresh_tokens SET revoked_at = now() WHERE id = ? AND revoked_at IS NULL", id);
    }

    public void revokeAllForSession(UUID sessionId) {
        jdbc.update("UPDATE refresh_tokens SET revoked_at = now() WHERE session_id = ? AND revoked_at IS NULL",
                sessionId);
    }

    public int revokeAllForUser(UUID userId) {
        return jdbc.update("UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = ? AND revoked_at IS NULL",
                userId);
    }

    private static Instant toInstant(OffsetDateTime value) {
        return value == null ? null : value.toInstant();
    }
}
