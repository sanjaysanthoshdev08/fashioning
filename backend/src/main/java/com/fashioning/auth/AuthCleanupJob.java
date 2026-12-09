package com.fashioning.auth;

import java.time.Instant;

import com.fashioning.config.AppProperties;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Hourly housekeeping: removes expired tokens, old sessions and old failed-login records. */
@Component
public class AuthCleanupJob {

    private static final Logger log = LoggerFactory.getLogger(AuthCleanupJob.class);

    private final JdbcTemplate jdbc;
    private final FailedLoginStore failedLogins;
    private final AppProperties properties;

    public AuthCleanupJob(JdbcTemplate jdbc, FailedLoginStore failedLogins, AppProperties properties) {
        this.jdbc = jdbc;
        this.failedLogins = failedLogins;
        this.properties = properties;
    }

    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT1H")
    public void cleanUp() {
        // Rotated tokens are kept until they expire so that reuse can still be detected.
        int tokens = jdbc.update("DELETE FROM refresh_tokens WHERE expires_at < now()");
        int resets = jdbc.update("DELETE FROM password_reset_tokens WHERE expires_at < now() - interval '1 day'");
        int sessions = jdbc.update("""
                DELETE FROM login_sessions s
                WHERE (s.revoked_at IS NOT NULL OR s.last_used_at < now() - make_interval(secs => ?))
                  AND NOT EXISTS (SELECT 1 FROM refresh_tokens t WHERE t.session_id = s.id)
                """, properties.jwt().refreshTokenTtl().toSeconds());
        int failures = failedLogins.deleteOlderThan(Instant.now().minus(properties.loginRateLimit().window()));
        if (tokens + resets + sessions + failures > 0) {
            log.info("Auth cleanup removed {} refresh token(s), {} reset token(s), {} session(s), {} failed login(s)",
                    tokens, resets, sessions, failures);
        }
    }
}
