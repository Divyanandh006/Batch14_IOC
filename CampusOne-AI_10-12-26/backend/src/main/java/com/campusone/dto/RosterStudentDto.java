package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RosterStudentDto {
    private Long studentId;
    private String name;
    private String email;
    private Integer admissionYear;
    private Integer semester;
}
