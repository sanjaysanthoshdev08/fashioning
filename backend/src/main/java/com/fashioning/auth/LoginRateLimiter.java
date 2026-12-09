package com.fashioning.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

import com.fashioning.common.error.ApiException;
import com.fashioning.config.AppProperties;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/**
 * Blocks an IP address for a few minutes after too many failed logins.
 * Failures are stored in the database so the limit survives restarts and works with several instances.
 */
@Service
public class LoginRateLimiter {

    private final FailedLoginStore failedLogins;
    private final AppProperties.LoginRateLimit settings;

    public LoginRateLimiter(FailedLoginStore failedLogins, AppProperties properties) {
        this.failedLogins = failedLogins;
        this.settings = properties.loginRateLimit();
    }

    /** Throws 429 with Retry-After while the address is blocked. */
    public void checkAllowed(String ipAddress) {
        Instant now = Instant.now();
        var summary = failedLogins.summarize(ipAddress, now.minus(settings.window()));
        if (summary.count() < settings.maxFailures()) {
            return;
        }
        // Blocked for blockDuration after the latest failure; one more failure after that blocks again.
        Instant blockedUntil = summary.latest().plus(settings.blockDuration());
        if (now.isBefore(blockedUntil)) {
            long retryAfter = Math.max(1, Duration.between(now, blockedUntil).toSeconds() + 1);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_LOGIN_ATTEMPTS",
                    "Too many failed login attempts. Try again later.",
                    Map.of("Retry-After", Long.toString(retryAfter)));
        }
    }

    public void recordFailure(String ipAddress, String email) {
        failedLogins.record(ipAddress, email);
    }

    public void reset(String ipAddress) {
        failedLogins.clear(ipAddress);
    }
}
