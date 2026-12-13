package com.gamedemo.repository;

import com.gamedemo.db.NamedParameterTemplate;
import com.gamedemo.db.RowMapper;
import com.gamedemo.dto.DailyMetricDTO;
import com.gamedemo.dto.DownloadEventDTO;
import com.gamedemo.model.DownloadRecord;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.time.LocalDate;
import java.util.*;

@ApplicationScoped
public class DownloadRepository {

    private final NamedParameterTemplate jdbcTemplate;

    @Inject
    public DownloadRepository(NamedParameterTemplate jdbcTemplate) {
        this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "NamedParameterTemplate must not be null");
    }

    private static final RowMapper<DownloadEventDTO> EVENT_MAPPER = (rs, rowNum) -> new DownloadEventDTO(
            (UUID) rs.getObject("id"),
            rs.getTimestamp("downloaded_at").toInstant(),
            rs.getString("ip_address"),
            rs.getString("game_slug"),
            rs.getString("platform")
    );

    public DownloadRecord save(DownloadRecord record) {
        Objects.requireNonNull(record, "DownloadRecord cannot be null");
        String sql = """
            INSERT INTO downloads (id, user_id, downloaded_at, ip_address, game_slug, platform)
            VALUES (:id, :userId, :downloadedAt, :ipAddress, :gameSlug, :platform)
            """;
        Map<String, Object> params = new HashMap<>();
        params.put("id", record.id());
        params.put("userId", record.userId());
        params.put("downloadedAt", record.downloadedAt());
        params.put("ipAddress", record.ipAddress());
        params.put("gameSlug", record.gameSlug());
        params.put("platform", record.platform());
        jdbcTemplate.update(sql, params);
        return record;
    }

    public long count() {
        return jdbcTemplate.queryOne("SELECT count(*) AS total FROM downloads", Map.of(), (rs, n) -> rs.getLong("total")).orElse(0L);
    }

    public Map<String, Long> countByPlatform() {
        Map<String, Long> out = new LinkedHashMap<>();
        jdbcTemplate.query("SELECT COALESCE(platform, 'unknown') AS p, count(*) AS c FROM downloads GROUP BY 1 ORDER BY 2 DESC", Map.of(),
                (rs, n) -> out.put(rs.getString("p"), rs.getLong("c")));
        return out;
    }

    /** Downloads per UTC day for the last {@code days} days, oldest first, zero-filled. */
    public List<DailyMetricDTO> daily(int days) {
        Map<LocalDate, Long> counts = new HashMap<>();
        jdbcTemplate.query("""
                SELECT (downloaded_at AT TIME ZONE 'UTC')::date AS d, count(*) AS c FROM downloads
                WHERE downloaded_at >= NOW() - make_interval(days => :days) GROUP BY 1
                """, Map.of("days", days), (rs, n) -> counts.put(rs.getDate("d").toLocalDate(), rs.getLong("c")));
        LocalDate today = LocalDate.now(java.time.ZoneOffset.UTC);
        List<DailyMetricDTO> out = new ArrayList<>();
        for (int i = days - 1; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            out.add(new DailyMetricDTO(d, counts.getOrDefault(d, 0L)));
        }
        return out;
    }

    public List<DownloadEventDTO> findRecentEvents(int limit) {
        String sql = """
            SELECT id, downloaded_at, ip_address, game_slug, platform
            FROM downloads ORDER BY downloaded_at DESC LIMIT :limit
            """;
        return jdbcTemplate.query(sql, Map.of("limit", limit), EVENT_MAPPER);
    }
}
