package com.fashioning.auth;

import jakarta.servlet.http.HttpServletRequest;

/** Who is calling: stored on the login session and used by the login rate limit. */
public record ClientInfo(String ipAddress, String userAgent) {

    /** Uses the direct client address. Behind a reverse proxy, configure forwarded headers before relying on it. */
    public static ClientInfo from(HttpServletRequest request) {
        return new ClientInfo(request.getRemoteAddr(), request.getHeader("User-Agent"));
    }
}
