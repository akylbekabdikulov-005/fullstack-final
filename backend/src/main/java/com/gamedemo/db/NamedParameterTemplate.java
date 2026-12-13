package com.gamedemo.db;

import io.agroal.api.AgroalDataSource;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.jboss.logging.Logger;

import java.sql.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@ApplicationScoped
public class NamedParameterTemplate {

    private static final Logger LOG = Logger.getLogger(NamedParameterTemplate.class);
    private static final Pattern NAMED_PARAM_PATTERN = Pattern.compile("(?<!:):([a-zA-Z_][a-zA-Z0-9_]*)");

    private final AgroalDataSource dataSource;

    @Inject
    public NamedParameterTemplate(AgroalDataSource dataSource) {
        this.dataSource = Objects.requireNonNull(dataSource, "AgroalDataSource must not be null");
    }

    public <T> List<T> query(String sql, Map<String, Object> params, RowMapper<T> mapper) {
        Objects.requireNonNull(sql, "SQL statement must not be null");
        Objects.requireNonNull(params, "Parameters map must not be null");
        Objects.requireNonNull(mapper, "RowMapper must not be null");

        ParsedSql parsed = parse(sql);
        List<T> results = new ArrayList<>();

        try (Connection conn = dataSource.getConnection();
             PreparedStatement stmt = conn.prepareStatement(parsed.jdbcSql())) {

            bindParameters(stmt, parsed.paramNames(), params);

            try (ResultSet rs = stmt.executeQuery()) {
                int rowNum = 0;
                while (rs.next()) {
                    T mapped = mapper.mapRow(rs, rowNum++);
                    if (mapped != null) {
                        results.add(mapped);
                    }
                }
            }
            return Collections.unmodifiableList(results);
        } catch (SQLException e) {
            LOG.errorf("Error executing query: %s", parsed.jdbcSql());
            throw new RuntimeException("Database query failed: " + e.getMessage(), e);
        }
    }

    public <T> Optional<T> queryOne(String sql, Map<String, Object> params, RowMapper<T> mapper) {
        List<T> results = query(sql, params, mapper);
        if (results.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(results.get(0));
    }

    public int update(String sql, Map<String, Object> params) {
        Objects.requireNonNull(sql, "SQL statement must not be null");
        Objects.requireNonNull(params, "Parameters map must not be null");

        ParsedSql parsed = parse(sql);

        try (Connection conn = dataSource.getConnection();
             PreparedStatement stmt = conn.prepareStatement(parsed.jdbcSql())) {

            bindParameters(stmt, parsed.paramNames(), params);
            return stmt.executeUpdate();
        } catch (SQLException e) {
            LOG.errorf("Error executing update: %s", parsed.jdbcSql());
            throw new RuntimeException("Database update failed: " + e.getMessage(), e);
        }
    }

    public void execute(String sql) {
        Objects.requireNonNull(sql, "SQL statement must not be null");

        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.execute(sql);
        } catch (SQLException e) {
            LOG.errorf("Error executing raw statement: %s", sql);
            throw new RuntimeException("Database execution failed: " + e.getMessage(), e);
        }
    }

    private ParsedSql parse(String sql) {
        List<String> paramNames = new ArrayList<>();
        Matcher matcher = NAMED_PARAM_PATTERN.matcher(sql);
        StringBuilder sb = new StringBuilder();

        while (matcher.find()) {
            paramNames.add(matcher.group(1));
            matcher.appendReplacement(sb, "?");
        }
        matcher.appendTail(sb);

        return new ParsedSql(sb.toString(), Collections.unmodifiableList(paramNames));
    }

    private void bindParameters(PreparedStatement stmt, List<String> paramNames, Map<String, Object> params) throws SQLException {
        for (int i = 0; i < paramNames.size(); i++) {
            String name = paramNames.get(i);
            Object value = params.get(name);
            int paramIndex = i + 1;

            if (value == null) {
                stmt.setObject(paramIndex, null);
            } else if (value instanceof UUID uuid) {
                stmt.setObject(paramIndex, uuid);
            } else if (value instanceof Instant instant) {
                stmt.setTimestamp(paramIndex, Timestamp.from(instant));
            } else if (value instanceof LocalDate localDate) {
                stmt.setDate(paramIndex, java.sql.Date.valueOf(localDate));
            } else if (value instanceof Enum<?> enumValue) {
                stmt.setString(paramIndex, enumValue.name());
            } else {
                stmt.setObject(paramIndex, value);
            }
        }
    }

    private record ParsedSql(String jdbcSql, List<String> paramNames) {}
}

