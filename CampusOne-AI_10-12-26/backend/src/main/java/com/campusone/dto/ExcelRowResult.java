package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ExcelRowResult {
    private int rowNumber;
    private boolean valid;
    private String name;
    private String role;
    private String departmentCode;
    private Integer admissionYear;
    private String initial;
    private String generatedEmail;
    private List<String> errors;
}
