package com.gamedemo.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public record FeedbackRecord(
        UUID id,
        UUID userId,
        int rating,
        String reviewText,
        String referralSource,
        String gameSlug,
        String platform,
        String ipAddress,
        Instant createdAt
) {
    public FeedbackRecord {
        Objects.requireNonNull(id, "Feedback ID cannot be null");
        Objects.requireNonNull(userId, "User ID cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
        if (rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5 stars");
        }
        reviewText = reviewText != null ? reviewText.trim() : "";
        referralSource = referralSource != null && !referralSource.isBlank() ? referralSource.trim() : "Other";
    }
}
