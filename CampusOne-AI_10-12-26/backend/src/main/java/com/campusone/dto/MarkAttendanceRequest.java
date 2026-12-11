package com.campusone.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Data
public class MarkAttendanceRequest {
    @NotNull
    private Long subjectId;
    @NotNull
    private LocalDate date;
    @NotNull
    private String period;
    private Integer semester;
    private String academicYear;
    // studentId -> status (PRESENT/ABSENT/LATE)
    @NotNull
    private Map<Long, String> records;
}
