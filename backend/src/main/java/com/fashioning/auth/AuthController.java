package com.fashioning.auth;

import java.util.UUID;

import com.fashioning.auth.AuthDtos.AuthResponse;
import com.fashioning.auth.AuthDtos.LoginRequest;
import com.fashioning.auth.AuthDtos.RegisterRequest;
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
    private final AccessTokenService accessTokens;
    private final RefreshTokenCookie cookie;

    public AuthController(AuthService authService, AccessTokenService accessTokens, RefreshTokenCookie cookie) {
        this.authService = authService;
        this.accessTokens = accessTokens;
        this.cookie = cookie;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return sessionResponse(HttpStatus.CREATED, authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        // Uses the direct client address. Behind a reverse proxy, configure forwarded headers before relying on this.
        return sessionResponse(HttpStatus.OK, authService.login(request, http.getRemoteAddr()));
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
                    java.util.Map.of(HttpHeaders.SET_COOKIE, cookie.clear().toString()));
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
