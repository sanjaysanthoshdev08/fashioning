package com.fashioning.auth;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Map;

import com.fashioning.common.error.ApiException;
import com.fashioning.config.AppProperties;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Blocks login for an IP + email pair after too many failed attempts inside a sliding window.
 * Failures are stored in the database so the limit survives restarts and works with several instances.
 */
@Service
public class LoginRateLimiter {

    private final JdbcTemplate jdbc;
    private final int maxFailures;
    private final Duration window;

    public LoginRateLimiter(JdbcTemplate jdbc, AppProperties properties) {
        this.jdbc = jdbc;
        this.maxFailures = properties.loginRateLimit().maxFailures();
        this.window = properties.loginRateLimit().window();
    }

    /** Throws 429 with Retry-After when the pair has reached the failure limit. */
    public void checkAllowed(String ip, String email) {
        Instant windowStart = Instant.now().minus(window);
        // The oldest failure that still counts decides when the next attempt is allowed.
        var row = jdbc.queryForMap("""
                SELECT count(*) AS failures, min(attempted_at) AS oldest
                FROM failed_logins
                WHERE ip_address = ? AND email = ? AND attempted_at > ?
                """, ip, email, Timestamp.from(windowStart));
        long failures = ((Number) row.get("failures")).longValue();
        if (failures < maxFailures) {
            return;
        }
        Instant oldest = toInstant(row.get("oldest"));
        long retryAfter = Math.max(1, Duration.between(Instant.now(), oldest.plus(window)).toSeconds() + 1);
        throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_LOGIN_ATTEMPTS",
                "Too many failed login attempts. Try again later.",
                Map.of("Retry-After", Long.toString(retryAfter)));
    }

    public void recordFailure(String ip, String email) {
        jdbc.update("INSERT INTO failed_logins (ip_address, email) VALUES (?, ?)", ip, email);
        // Housekeeping: old rows no longer matter.
        jdbc.update("DELETE FROM failed_logins WHERE attempted_at < ?", Timestamp.from(Instant.now().minus(window)));
    }

    public void reset(String ip, String email) {
        jdbc.update("DELETE FROM failed_logins WHERE ip_address = ? AND email = ?", ip, email);
    }

    private static Instant toInstant(Object value) {
        if (value instanceof Timestamp ts) {
            return ts.toInstant();
        }
        if (value instanceof OffsetDateTime odt) {
            return odt.toInstant();
        }
        throw new IllegalStateException("Unexpected timestamp type: " + value);
    }
}
