package com.fashioning.auth;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class RefreshTokenRepository {

    public record StoredRefreshToken(
            UUID id, UUID userId, Instant expiresAt, Instant revokedAt, UUID replacedBy) {
    }

    private static final RowMapper<StoredRefreshToken> ROW_MAPPER = (rs, n) -> new StoredRefreshToken(
            rs.getObject("id", UUID.class),
            rs.getObject("user_id", UUID.class),
            rs.getObject("expires_at", OffsetDateTime.class).toInstant(),
            toInstant(rs.getObject("revoked_at", OffsetDateTime.class)),
            rs.getObject("replaced_by", UUID.class));

    private final JdbcTemplate jdbc;

    public RefreshTokenRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public UUID create(UUID userId, String tokenHash, Instant expiresAt) {
        return jdbc.queryForObject(
                "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?) RETURNING id",
                UUID.class, userId, tokenHash, Timestamp.from(expiresAt));
    }

    /** Locks the row so two concurrent refreshes with the same token cannot both succeed. */
    public Optional<StoredRefreshToken> findByHashForUpdate(String tokenHash) {
        return jdbc.query("""
                SELECT id, user_id, expires_at, revoked_at, replaced_by
                FROM refresh_tokens WHERE token_hash = ? FOR UPDATE
                """, ROW_MAPPER, tokenHash).stream().findFirst();
    }

    public void markRotated(UUID id, UUID replacedBy) {
        jdbc.update("UPDATE refresh_tokens SET revoked_at = now(), replaced_by = ? WHERE id = ?", replacedBy, id);
    }

    public void revokeByHash(String tokenHash) {
        jdbc.update("UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = ? AND revoked_at IS NULL",
                tokenHash);
    }

    public int revokeAllForUser(UUID userId) {
        return jdbc.update("UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = ? AND revoked_at IS NULL",
                userId);
    }

    private static Instant toInstant(OffsetDateTime value) {
        return value == null ? null : value.toInstant();
    }
}
