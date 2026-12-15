package com.fashioning.auth;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;

import com.fashioning.common.error.ApiException;
import com.fashioning.config.AppProperties;
import com.fashioning.mail.EmailSender;
import com.fashioning.user.UserStore;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Forgot-password (emails a one-time link) and reset-password (sets a new password with that link). */
@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);

    private final UserStore users;
    private final PasswordResetTokenStore resetTokens;
    private final RefreshTokenService refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final EmailSender emailSender;
    private final AppProperties properties;

    public PasswordResetService(UserStore users, PasswordResetTokenStore resetTokens,
            RefreshTokenService refreshTokens, PasswordEncoder passwordEncoder, EmailSender emailSender,
            AppProperties properties) {
        this.users = users;
        this.resetTokens = resetTokens;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.emailSender = emailSender;
        this.properties = properties;
    }

    /** Sends a reset link if the email belongs to an account. Says nothing either way, to hide which emails exist. */
    @Transactional
    public void requestReset(String email) {
        users.findByEmail(email.trim().toLowerCase(Locale.ROOT)).ifPresent(user -> {
            resetTokens.invalidateAllForUser(user.id());
            String raw = TokenHashing.newToken();
            resetTokens.create(user.id(), TokenHashing.sha256(raw),
                    Instant.now().plus(properties.passwordReset().tokenTtl()));

            String link = properties.baseUrl().replaceAll("/+$", "") + "/reset-password?token="
                    + URLEncoder.encode(raw, StandardCharsets.UTF_8);
            long minutes = properties.passwordReset().tokenTtl().toMinutes();
            sendQuietly(user.email(), "Reset your Fashioning password", """
                    Hello %s,

                    Someone asked to reset the password for your Fashioning account.
                    Open this link to choose a new password (valid for %d minutes):

                    %s

                    If this was not you, ignore this email. Your password stays the same.
                    """.formatted(user.displayName(), minutes, link));
        });
    }

    /**
     * A mail failure must not change the answer: an error only for known emails would reveal which accounts exist.
     * The failure is logged so it can be fixed.
     */
    private void sendQuietly(String to, String subject, String body) {
        try {
            emailSender.send(to, subject, body);
        } catch (RuntimeException ex) {
            log.error("Could not send password reset email (check the SPRING_MAIL_* settings): {}", ex.getMessage());
        }
    }

    /** Sets a new password and logs the user out everywhere. */
    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        var userId = resetTokens.consume(TokenHashing.sha256(rawToken))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_RESET_TOKEN",
                        "This reset link is invalid or has expired. Please request a new one."));
        users.updatePassword(userId, passwordEncoder.encode(newPassword));
        resetTokens.invalidateAllForUser(userId);
        refreshTokens.revokeAllForUser(userId);
    }
}
