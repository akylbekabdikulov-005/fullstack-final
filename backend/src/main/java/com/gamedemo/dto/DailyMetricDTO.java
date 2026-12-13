package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;
import java.time.LocalDate;
import java.util.Objects;

@RegisterForReflection
public record DailyMetricDTO(
        LocalDate date,
        long count
) {
    public DailyMetricDTO {
        Objects.requireNonNull(date, "Date cannot be null");
    }
}
