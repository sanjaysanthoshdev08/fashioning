package com.fashioning.auth;

import java.util.Locale;
import java.util.UUID;

import com.fashioning.auth.AuthDtos.LoginRequest;
import com.fashioning.auth.AuthDtos.RegisterRequest;
import com.fashioning.common.error.ApiException;
import com.fashioning.user.Role;
import com.fashioning.user.User;
import com.fashioning.user.UserStore;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    /** A logged-in session: the user plus a new refresh token for the cookie. */
    public record Session(User user, String refreshToken) {
    }

    private final UserStore users;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokens;
    private final LoginRateLimiter rateLimiter;
    // Compared against when the email is unknown, so the response time does not reveal which emails exist.
    private final String dummyHash;

    public AuthService(UserStore users, PasswordEncoder passwordEncoder, RefreshTokenService refreshTokens,
            LoginRateLimiter rateLimiter) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokens = refreshTokens;
        this.rateLimiter = rateLimiter;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public Session register(RegisterRequest request, ClientInfo client) {
        String email = normalizeEmail(request.email());
        User user;
        try {
            user = users.create(email, passwordEncoder.encode(request.password()), request.displayName().trim(),
                    Role.USER);
        } catch (DuplicateKeyException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN", "An account with this email already exists.");
        }
        return new Session(user, refreshTokens.startSession(user.id(), client));
    }

    public Session login(LoginRequest request, ClientInfo client) {
        String email = normalizeEmail(request.email());
        rateLimiter.checkAllowed(client.ipAddress());

        User user = users.findByEmail(email).orElse(null);
        String hash = user != null ? user.passwordHash() : dummyHash;
        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);
        if (user == null || !passwordMatches) {
            rateLimiter.recordFailure(client.ipAddress(), email);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email or password is incorrect.");
        }
        rateLimiter.reset(client.ipAddress());
        return new Session(user, refreshTokens.startSession(user.id(), client));
    }

    public Session refresh(String rawRefreshToken) {
        RefreshTokenService.Rotation rotation = refreshTokens.rotate(rawRefreshToken);
        User user = users.findById(rotation.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN",
                        "Your session has expired. Please log in again."));
        return new Session(user, rotation.newToken());
    }

    public void logout(String rawRefreshToken) {
        refreshTokens.endSession(rawRefreshToken);
    }

    public User currentUser(UUID userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User no longer exists."));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
