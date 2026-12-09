package com.fashioning.auth;

import java.time.Instant;
import java.util.UUID;

import com.fashioning.user.User;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Request and response bodies for /api/v1/auth. */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Email must be a valid email address.")
            @Size(max = 254, message = "Email must be at most 254 characters.")
            String email,

            // BCrypt only uses the first 72 bytes, so longer passwords are rejected rather than silently cut.
            @NotBlank(message = "Password is required.")
            @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters.")
            String password,

            @NotBlank(message = "Name is required.")
            @Size(max = 100, message = "Name must be at most 100 characters.")
            String displayName) {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required.")
            @Size(max = 254, message = "Email must be at most 254 characters.")
            String email,

            @NotBlank(message = "Password is required.")
            @Size(max = 72, message = "Password must be at most 72 characters.")
            String password) {
    }

    public record ForgotPasswordRequest(
            @NotBlank(message = "Email is required.")
            @Size(max = 254, message = "Email must be at most 254 characters.")
            String email) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "Reset token is required.")
            @Size(max = 200, message = "Reset token is too long.")
            String token,

            @NotBlank(message = "Password is required.")
            @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters.")
            String newPassword) {
    }

    public record UserResponse(UUID id, String email, String displayName, String role, Instant createdAt) {
        public static UserResponse from(User user) {
            return new UserResponse(user.id(), user.email(), user.displayName(), user.role().name(), user.createdAt());
        }
    }

    public record AuthResponse(String accessToken, String tokenType, long expiresIn, UserResponse user) {
    }
}
