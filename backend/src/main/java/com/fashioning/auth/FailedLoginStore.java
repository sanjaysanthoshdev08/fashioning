package com.fashioning.auth;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Data access for failed_logins, used by the login rate limit. */
@Repository
public class FailedLoginStore {

    /** Failures from one IP since a point in time, and when the most recent one happened. */
    public record FailureSummary(long count, Instant latest) {
    }

    private final JdbcTemplate jdbc;

    public FailedLoginStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public FailureSummary summarize(String ipAddress, Instant since) {
        Map<String, Object> row = jdbc.queryForMap("""
                SELECT count(*) AS failures, max(attempted_at) AS latest
                FROM failed_logins WHERE ip_address = ? AND attempted_at > ?
                """, ipAddress, Timestamp.from(since));
        return new FailureSummary(((Number) row.get("failures")).longValue(), toInstant(row.get("latest")));
    }

    public void record(String ipAddress, String email) {
        jdbc.update("INSERT INTO failed_logins (ip_address, email) VALUES (?, ?)", ipAddress, email);
    }

    public void clear(String ipAddress) {
        jdbc.update("DELETE FROM failed_logins WHERE ip_address = ?", ipAddress);
    }

    public int deleteOlderThan(Instant cutoff) {
        return jdbc.update("DELETE FROM failed_logins WHERE attempted_at < ?", Timestamp.from(cutoff));
    }

    private static Instant toInstant(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Timestamp ts) {
            return ts.toInstant();
        }
        if (value instanceof OffsetDateTime odt) {
            return odt.toInstant();
        }
        throw new IllegalStateException("Unexpected timestamp type: " + value.getClass());
    }
}
