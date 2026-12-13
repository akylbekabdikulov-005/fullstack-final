package com.gamedemo.service;

import com.gamedemo.model.UserRecord;
import io.smallrye.jwt.build.Jwt;
import jakarta.enterprise.context.ApplicationScoped;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.Set;

@ApplicationScoped
public class TokenService {

    @ConfigProperty(name = "mp.jwt.verify.issuer", defaultValue = "https://gamedemo.local")
    String issuer;

    @ConfigProperty(name = "smallrye.jwt.new-token.lifespan", defaultValue = "604800")
    long lifespanSeconds;

    public String generateToken(UserRecord user) {
        Objects.requireNonNull(user, "UserRecord cannot be null");

        Instant now = Instant.now();
        Instant expiresAt = now.plus(Duration.ofSeconds(lifespanSeconds));

        return Jwt.issuer(issuer)
                .upn(user.email())
                .subject(user.id().toString())
                .groups(Set.of(user.role().name()))
                .claim("userId", user.id().toString())
                .claim("email", user.email())
                .claim("name", user.name())
                .claim("role", user.role().name())
                .issuedAt(now)
                .expiresAt(expiresAt)
                .sign();
    }
}
