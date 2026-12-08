package com.fashioning.user;

import java.time.Instant;
import java.util.UUID;

public record User(
        UUID id,
        String email,
        String passwordHash,
        String displayName,
        Role role,
        Instant createdAt) {
}
