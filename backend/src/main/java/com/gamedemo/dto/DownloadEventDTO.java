package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@RegisterForReflection
public record DownloadEventDTO(
        UUID id,
        Instant downloadedAt,
        String ipAddress,
        String gameSlug,
        String platform
) {
    public DownloadEventDTO {
        Objects.requireNonNull(id, "ID cannot be null");
        Objects.requireNonNull(downloadedAt, "DownloadedAt cannot be null");
    }
}
