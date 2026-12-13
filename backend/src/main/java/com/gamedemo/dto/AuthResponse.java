package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;
import java.util.Objects;

@RegisterForReflection
public record AuthResponse(
        String token,
        UserDTO user
) {
    public AuthResponse {
        Objects.requireNonNull(token, "JWT token cannot be null");
        Objects.requireNonNull(user, "User cannot be null");
    }
}
