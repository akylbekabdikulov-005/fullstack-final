package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;
import java.util.List;
import java.util.Map;

@RegisterForReflection
public record AdminStatsResponse(
        long totalDownloads,
        long totalFeedback,
        double averageRating,
        List<DailyMetricDTO> dailyDownloads,
        Map<String, Long> referralBreakdown,
        Map<String, Long> downloadsByPlatform,
        List<DownloadEventDTO> recentDownloads,
        List<FeedbackResponse> recentFeedback
) {
    public AdminStatsResponse {
        dailyDownloads = List.copyOf(dailyDownloads);
        referralBreakdown = java.util.Collections.unmodifiableMap(new java.util.LinkedHashMap<>(referralBreakdown));
        downloadsByPlatform = java.util.Collections.unmodifiableMap(new java.util.LinkedHashMap<>(downloadsByPlatform));
        recentDownloads = List.copyOf(recentDownloads);
        recentFeedback = List.copyOf(recentFeedback);
    }
}
