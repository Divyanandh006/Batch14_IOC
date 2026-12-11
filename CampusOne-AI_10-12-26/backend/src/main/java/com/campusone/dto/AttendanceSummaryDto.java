package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AttendanceSummaryDto {
    private Integer semester;
    private String academicYear;
    private String subjectCode;
    private String subjectName;
    private long totalDays;
    private long presentDays;
    private long absentDays;
    private double percentage;
}
