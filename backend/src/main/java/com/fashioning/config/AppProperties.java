package com.fashioning.config;

import java.time.Duration;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Typed view of the {@code app.*} settings in application.yml. */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @NotBlank String baseUrl,
        @Valid @NotNull Jwt jwt,
        @Valid @NotNull Cors cors,
        @Valid @NotNull Cookie cookie,
        @Valid @NotNull LoginRateLimit loginRateLimit,
        @Valid @NotNull PasswordReset passwordReset,
        @Valid @NotNull Mail mail) {

    public record Jwt(
            @NotBlank String secret,
            @NotBlank String issuer,
            @NotNull Duration accessTokenTtl,
            @NotNull Duration refreshTokenTtl) {
    }

    public record Cors(@NotEmpty List<String> allowedOrigins) {
    }

    public record Cookie(boolean secure) {
    }

    public record LoginRateLimit(@Min(1) int maxFailures, @NotNull Duration window, @NotNull Duration blockDuration) {
    }

    public record PasswordReset(@NotNull Duration tokenTtl) {
    }

    public record Mail(String host, int port, String username, String password, @NotBlank String from) {

        public boolean enabled() {
            return host != null && !host.isBlank();
        }
    }
}
