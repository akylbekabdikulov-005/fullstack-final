package com.gamedemo.repository;

import com.gamedemo.db.NamedParameterTemplate;
import com.gamedemo.db.RowMapper;
import com.gamedemo.model.Role;
import com.gamedemo.model.UserRecord;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.*;

@ApplicationScoped
public class UserRepository {

    private final NamedParameterTemplate jdbcTemplate;

    @Inject
    public UserRepository(NamedParameterTemplate jdbcTemplate) {
        this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "NamedParameterTemplate must not be null");
    }

    private static final RowMapper<UserRecord> USER_MAPPER = (rs, rowNum) -> new UserRecord(
            (UUID) rs.getObject("id"),
            rs.getString("email"),
            rs.getString("name"),
            rs.getString("google_id"),
            Role.valueOf(rs.getString("role")),
            rs.getTimestamp("created_at").toInstant()
    );

    public Optional<UserRecord> findById(UUID id) {
        Objects.requireNonNull(id, "ID cannot be null");
        String sql = "SELECT id, email, name, google_id, role, created_at FROM users WHERE id = :id";
        return jdbcTemplate.queryOne(sql, Map.of("id", id), USER_MAPPER);
    }

    public Optional<UserRecord> findByEmail(String email) {
        Objects.requireNonNull(email, "Email cannot be null");
        String sql = "SELECT id, email, name, google_id, role, created_at FROM users WHERE email = :email";
        return jdbcTemplate.queryOne(sql, Map.of("email", email.trim().toLowerCase()), USER_MAPPER);
    }

    public Optional<UserRecord> findByGoogleId(String googleId) {
        Objects.requireNonNull(googleId, "Google ID cannot be null");
        String sql = "SELECT id, email, name, google_id, role, created_at FROM users WHERE google_id = :googleId";
        return jdbcTemplate.queryOne(sql, Map.of("googleId", googleId), USER_MAPPER);
    }

    public UserRecord save(UserRecord user) {
        Objects.requireNonNull(user, "UserRecord cannot be null");
        String sql = """
            INSERT INTO users (id, email, name, google_id, role, created_at)
            VALUES (:id, :email, :name, :googleId, :role, :createdAt)
            ON CONFLICT (id) DO UPDATE SET
                name = EXCLUDED.name,
                google_id = COALESCE(EXCLUDED.google_id, users.google_id),
                role = EXCLUDED.role
            """;

        Map<String, Object> params = new HashMap<>();
        params.put("id", user.id());
        params.put("email", user.email());
        params.put("name", user.name());
        params.put("googleId", user.googleId());
        params.put("role", user.role());
        params.put("createdAt", user.createdAt());

        jdbcTemplate.update(sql, params);
        return user;
    }

    public void updateRole(UUID id, Role role) {
        Objects.requireNonNull(id, "User ID cannot be null");
        Objects.requireNonNull(role, "Role cannot be null");
        String sql = "UPDATE users SET role = :role WHERE id = :id";
        jdbcTemplate.update(sql, Map.of("role", role, "id", id));
    }

    public List<UserRecord> findAll() {
        String sql = "SELECT id, email, name, google_id, role, created_at FROM users ORDER BY created_at DESC";
        return jdbcTemplate.query(sql, Map.of(), USER_MAPPER);
    }
}

