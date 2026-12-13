package com.gamedemo.repository;

import com.gamedemo.db.NamedParameterTemplate;
import com.gamedemo.db.RowMapper;
import com.gamedemo.dto.FeedbackResponse;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import com.gamedemo.model.FeedbackRecord;

import java.util.*;

@ApplicationScoped
public class FeedbackRepository {

    private final NamedParameterTemplate jdbcTemplate;

    @Inject
    public FeedbackRepository(NamedParameterTemplate jdbcTemplate) {
        this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "NamedParameterTemplate must not be null");
    }

    private static final RowMapper<FeedbackResponse> RESPONSE_MAPPER = (rs, rowNum) -> new FeedbackResponse(
            (UUID) rs.getObject("id"),
            (UUID) rs.getObject("user_id"),
            rs.getString("user_name"),
            rs.getString("user_email"),
            rs.getInt("rating"),
            rs.getString("review_text") != null ? rs.getString("review_text") : "",
            rs.getString("referral_source") != null ? rs.getString("referral_source") : "Other",
            rs.getString("game_slug"),
            rs.getString("platform"),
            rs.getTimestamp("created_at").toInstant()
    );

    public FeedbackRecord save(FeedbackRecord record) {
        Objects.requireNonNull(record, "FeedbackRecord cannot be null");
        String sql = """
            INSERT INTO feedback (id, user_id, rating, review_text, referral_source, game_slug, platform, ip_address, created_at)
            VALUES (:id, :userId, :rating, :reviewText, :referralSource, :gameSlug, :platform, :ipAddress, :createdAt)
            """;
        Map<String, Object> params = new HashMap<>(); // game/platform may be null
        params.put("id", record.id());
        params.put("userId", record.userId());
        params.put("rating", record.rating());
        params.put("reviewText", record.reviewText());
        params.put("referralSource", record.referralSource());
        params.put("gameSlug", record.gameSlug());
        params.put("platform", record.platform());
        params.put("ipAddress", record.ipAddress());
        params.put("createdAt", record.createdAt());
        jdbcTemplate.update(sql, params);
        return record;
    }

    public long count() {
        return jdbcTemplate.queryOne("SELECT count(*) AS total FROM feedback", Map.of(), (rs, n) -> rs.getLong("total")).orElse(0L);
    }

    public double averageRating() {
        return jdbcTemplate.queryOne("SELECT COALESCE(AVG(rating), 0) AS avg FROM feedback", Map.of(), (rs, n) -> rs.getDouble("avg")).orElse(0.0);
    }

    public Map<String, Long> countByReferral() {
        Map<String, Long> out = new LinkedHashMap<>();
        jdbcTemplate.query("SELECT referral_source, count(*) AS c FROM feedback GROUP BY referral_source", Map.of(),
                (rs, n) -> out.put(rs.getString("referral_source"), rs.getLong("c")));
        return out;
    }

    public List<FeedbackResponse> findRecent(int limit) {
        String sql = """
            SELECT f.id, f.user_id, u.name AS user_name, u.email AS user_email, f.rating, f.review_text,
                   f.referral_source, f.game_slug, f.platform, f.created_at
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            ORDER BY f.created_at DESC
            LIMIT :limit
            """;
        return jdbcTemplate.query(sql, Map.of("limit", limit), RESPONSE_MAPPER);
    }

}
