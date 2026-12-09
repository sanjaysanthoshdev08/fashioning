package com.fashioning.auth;

import java.time.Instant;
import java.util.UUID;

import com.fashioning.common.error.ApiException;
import com.fashioning.config.AppProperties;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Login sessions and their refresh tokens. Refresh tokens are random values given to the browser in a cookie
 * and stored only as SHA-256 hashes. Every refresh rotates the token. Presenting an already-rotated token is
 * treated as theft and revokes every session of that user.
 */
@Service
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);

    /** Result of a successful rotation: who the token belongs to and the new raw token for the cookie. */
    public record Rotation(UUID userId, String newToken) {
    }

    private final RefreshTokenStore tokens;
    private final LoginSessionStore sessions;
    private final AppProperties.Jwt jwtProperties;

    public RefreshTokenService(RefreshTokenStore tokens, LoginSessionStore sessions, AppProperties properties) {
        this.tokens = tokens;
        this.sessions = sessions;
        this.jwtProperties = properties.jwt();
    }

    /** Starts a new login session and returns its first raw refresh token (for the cookie). */
    @Transactional
    public String startSession(UUID userId, ClientInfo client) {
        UUID sessionId = sessions.create(userId, client.ipAddress(), client.userAgent());
        return issue(userId, sessionId);
    }

    @Transactional(noRollbackFor = ApiException.class) // keep the "revoke all" when reuse is detected
    public Rotation rotate(String rawToken) {
        var stored = tokens.findByHashForUpdate(TokenHashing.sha256(rawToken))
                .orElseThrow(RefreshTokenService::invalid);

        if (stored.replacedBy() != null) {
            int revoked = revokeAllForUser(stored.userId());
            log.warn("Refresh token reuse detected for user {}; revoked {} active token(s)", stored.userId(), revoked);
            throw invalid();
        }
        if (stored.revokedAt() != null || stored.expiresAt().isBefore(Instant.now())) {
            throw invalid();
        }

        String newRaw = TokenHashing.newToken();
        UUID newId = tokens.create(stored.userId(), stored.sessionId(), TokenHashing.sha256(newRaw),
                Instant.now().plus(jwtProperties.refreshTokenTtl()));
        tokens.markRotated(stored.id(), newId);
        if (stored.sessionId() != null) {
            sessions.touch(stored.sessionId());
        }
        return new Rotation(stored.userId(), newRaw);
    }

    /** Logout: ends the session the token belongs to. Unknown tokens are ignored. */
    @Transactional
    public void endSession(String rawToken) {
        tokens.findByHash(TokenHashing.sha256(rawToken)).ifPresent(token -> {
            if (token.sessionId() != null) {
                sessions.revoke(token.sessionId());
                tokens.revokeAllForSession(token.sessionId());
            } else {
                tokens.revoke(token.id());
            }
        });
    }

    /** Ends every session of the user (theft detected, password reset). */
    @Transactional
    public int revokeAllForUser(UUID userId) {
        sessions.revokeAllForUser(userId);
        return tokens.revokeAllForUser(userId);
    }

    private String issue(UUID userId, UUID sessionId) {
        String raw = TokenHashing.newToken();
        tokens.create(userId, sessionId, TokenHashing.sha256(raw), Instant.now().plus(jwtProperties.refreshTokenTtl()));
        return raw;
    }

    private static ApiException invalid() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN",
                "Your session has expired. Please log in again.");
    }
}
