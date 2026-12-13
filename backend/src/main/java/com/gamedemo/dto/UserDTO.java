package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;
import com.gamedemo.model.Role;
import com.gamedemo.model.UserRecord;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@RegisterForReflection
public record UserDTO(
        UUID id,
        String email,
        String name,
        Role role,
        Instant createdAt
) {
    public UserDTO {
        Objects.requireNonNull(id, "User ID cannot be null");
        Objects.requireNonNull(email, "Email cannot be null");
        Objects.requireNonNull(name, "Name cannot be null");
        Objects.requireNonNull(role, "Role cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }

    public static UserDTO fromRecord(UserRecord record) {
        Objects.requireNonNull(record, "UserRecord cannot be null");
        return new UserDTO(record.id(), record.email(), record.name(), record.role(), record.createdAt());
    }
}
