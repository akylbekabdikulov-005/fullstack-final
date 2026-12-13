package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;
import com.gamedemo.model.FeedbackRecord;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@RegisterForReflection
public record FeedbackResponse(
        UUID id,
        UUID userId,
        String userName,
        String userEmail,
        int rating,
        String reviewText,
        String referralSource,
        String gameSlug,
        String platform,
        Instant createdAt
) {
    public FeedbackResponse {
        Objects.requireNonNull(id, "ID cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
        userName = userName != null ? userName : "Anonymous";
        userEmail = userEmail != null ? userEmail : "";
    }

    public static FeedbackResponse fromRecord(FeedbackRecord r, String userName, String userEmail) {
        Objects.requireNonNull(r, "FeedbackRecord cannot be null");
        return new FeedbackResponse(r.id(), r.userId(), userName, userEmail, r.rating(), r.reviewText(),
                r.referralSource(), r.gameSlug(), r.platform(), r.createdAt());
    }
}
