package com.fashioning.auth;

import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Data access for login_sessions (one row per logged-in browser or device). */
@Repository
public class LoginSessionStore {

    private final JdbcTemplate jdbc;

    public LoginSessionStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public UUID create(UUID userId, String ipAddress, String userAgent) {
        return jdbc.queryForObject(
                "INSERT INTO login_sessions (user_id, ip_address, user_agent) VALUES (?, ?, ?) RETURNING id",
                UUID.class, userId, truncate(ipAddress, 64), truncate(userAgent, 512));
    }

    public void touch(UUID sessionId) {
        jdbc.update("UPDATE login_sessions SET last_used_at = now() WHERE id = ?", sessionId);
    }

    public void revoke(UUID sessionId) {
        jdbc.update("UPDATE login_sessions SET revoked_at = now() WHERE id = ? AND revoked_at IS NULL", sessionId);
    }

    public int revokeAllForUser(UUID userId) {
        return jdbc.update("UPDATE login_sessions SET revoked_at = now() WHERE user_id = ? AND revoked_at IS NULL",
                userId);
    }

    private static String truncate(String value, int max) {
        return value == null || value.length() <= max ? value : value.substring(0, max);
    }
}
