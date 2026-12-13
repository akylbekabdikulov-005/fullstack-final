package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;

@RegisterForReflection
public record AdminLoginRequest(String email, String password) {
    @Override
    public String toString() {
        return "AdminLoginRequest[email=" + email + ", password=***]";
    }
}
