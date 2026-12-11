package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;

@Data
@Builder
public class AttendanceRecordDto {
    private Long id;
    private LocalDate date;
    private String day;
    private String subjectCode;
    private String subjectName;
    private String period;
    private String status;
    private Integer semester;
    private String academicYear;
}
