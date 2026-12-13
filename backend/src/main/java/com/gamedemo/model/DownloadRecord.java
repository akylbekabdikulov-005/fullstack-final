package com.gamedemo.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** One click on a download link. Anonymous: {@code userId} is null unless an admin downloads while signed in. */
public record DownloadRecord(
        UUID id,
        UUID userId,
        Instant downloadedAt,
        String ipAddress,
        String gameSlug,
        String platform
) {
    public DownloadRecord {
        Objects.requireNonNull(id, "Download ID cannot be null");
        Objects.requireNonNull(downloadedAt, "DownloadedAt cannot be null");
        ipAddress = ipAddress != null ? ipAddress.trim() : "unknown";
    }
}
