package com.fashioning.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

import com.fashioning.common.error.ApiException;
import com.fashioning.config.AppProperties;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Opaque refresh tokens: random values given to the browser in a cookie, stored only as SHA-256 hashes.
 * Every refresh rotates the token. Presenting an already-rotated token is treated as theft and revokes
 * every session of that user.
 */
@Service
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    /** Result of a successful rotation: who the token belongs to and the new raw token for the cookie. */
    public record Rotation(UUID userId, String newToken) {
    }

    private final RefreshTokenRepository repository;
    private final AppProperties.Jwt jwtProperties;

    public RefreshTokenService(RefreshTokenRepository repository, AppProperties properties) {
        this.repository = repository;
        this.jwtProperties = properties.jwt();
    }

    /** Creates a new refresh token for the user and returns the raw value (to be put in the cookie). */
    @Transactional
    public String issue(UUID userId) {
        String raw = newRawToken();
        repository.create(userId, hash(raw), Instant.now().plus(jwtProperties.refreshTokenTtl()));
        return raw;
    }

    @Transactional(noRollbackFor = ApiException.class) // keep the "revoke all" when reuse is detected
    public Rotation rotate(String rawToken) {
        var stored = repository.findByHashForUpdate(hash(rawToken))
                .orElseThrow(RefreshTokenService::invalid);

        if (stored.replacedBy() != null) {
            int revoked = repository.revokeAllForUser(stored.userId());
            log.warn("Refresh token reuse detected for user {}; revoked {} active session(s)", stored.userId(), revoked);
            throw invalid();
        }
        if (stored.revokedAt() != null || stored.expiresAt().isBefore(Instant.now())) {
            throw invalid();
        }

        String newRaw = newRawToken();
        UUID newId = repository.create(stored.userId(), hash(newRaw),
                Instant.now().plus(jwtProperties.refreshTokenTtl()));
        repository.markRotated(stored.id(), newId);
        return new Rotation(stored.userId(), newRaw);
    }

    @Transactional
    public void revoke(String rawToken) {
        repository.revokeByHash(hash(rawToken));
    }

    public long ttlSeconds() {
        return jwtProperties.refreshTokenTtl().toSeconds();
    }

    private static ApiException invalid() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN",
                "Your session has expired. Please log in again.");
    }

    private static String newRawToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
