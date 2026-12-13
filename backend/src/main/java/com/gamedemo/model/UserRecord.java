package com.gamedemo.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public record UserRecord(
        UUID id,
        String email,
        String name,
        String googleId,
        Role role,
        Instant createdAt
) {
    public UserRecord {
        Objects.requireNonNull(id, "User ID cannot be null");
        Objects.requireNonNull(email, "Email cannot be null");
        Objects.requireNonNull(name, "Name cannot be null");
        Objects.requireNonNull(role, "Role cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
        email = email.trim().toLowerCase();
        name = name.trim();
    }
}

