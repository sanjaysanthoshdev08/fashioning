package com.fashioning.auth;

import java.util.Map;
import java.util.UUID;

import com.fashioning.auth.AuthDtos.AuthResponse;
import com.fashioning.auth.AuthDtos.ForgotPasswordRequest;
import com.fashioning.auth.AuthDtos.LoginRequest;
import com.fashioning.auth.AuthDtos.RegisterRequest;
import com.fashioning.auth.AuthDtos.ResetPasswordRequest;
import com.fashioning.auth.AuthDtos.UserResponse;
import com.fashioning.common.error.ApiException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final AccessTokenService accessTokens;
    private final RefreshTokenCookie cookie;

    public AuthController(AuthService authService, PasswordResetService passwordResetService,
            AccessTokenService accessTokens, RefreshTokenCookie cookie) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.accessTokens = accessTokens;
        this.cookie = cookie;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        return sessionResponse(HttpStatus.CREATED, authService.register(request, ClientInfo.from(http)));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return sessionResponse(HttpStatus.OK, authService.login(request, ClientInfo.from(http)));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = RefreshTokenCookie.NAME, required = false) String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN",
                    "Your session has expired. Please log in again.");
        }
        try {
            return sessionResponse(HttpStatus.OK, authService.refresh(refreshToken));
        } catch (ApiException ex) {
            // Clear a cookie that no longer works, so the browser stops sending it.
            throw new ApiException(ex.getStatus(), ex.getCode(), ex.getMessage(),
                    Map.of(HttpHeaders.SET_COOKIE, cookie.clear().toString()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = RefreshTokenCookie.NAME, required = false) String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            authService.logout(refreshToken);
        }
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie.clear().toString()).build();
    }

    /** Always 202, whether or not the email exists, so the answer does not reveal registered emails. */
    @PostMapping("/forgot-password")
    public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestReset(request.email());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return UserResponse.from(authService.currentUser(UUID.fromString(jwt.getSubject())));
    }

    private ResponseEntity<AuthResponse> sessionResponse(HttpStatus status, AuthService.Session session) {
        AuthResponse body = new AuthResponse(accessTokens.issue(session.user()), "Bearer", accessTokens.ttlSeconds(),
                UserResponse.from(session.user()));
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookie.create(session.refreshToken()).toString())
                .body(body);
    }
}
