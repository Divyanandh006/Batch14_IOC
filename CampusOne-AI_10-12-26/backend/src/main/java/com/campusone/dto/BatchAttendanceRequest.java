package com.campusone.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.Map;

/**
 * Batch class-attendance submission. subjectId is optional — when absent the
 * record is class-level attendance for the period.
 */
@Data
public class BatchAttendanceRequest {
    private Long subjectId; // optional
    @NotNull
    private LocalDate date;
    @NotNull
    private String period;
    private Integer semester;
    private String academicYear;
    // studentId -> status (PRESENT/ABSENT/LATE/ON_DUTY/LEAVE)
    @NotNull
    private Map<Long, String> records;
}
