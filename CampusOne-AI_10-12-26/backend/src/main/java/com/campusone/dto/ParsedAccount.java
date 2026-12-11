package com.campusone.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ParsedAccount {
    private String name;
    private String role; // STUDENT or STAFF
    private String departmentCode;
    private String departmentName;
    private Integer admissionYear;
    private String initial;
    private String generatedEmail;
    private boolean valid;
    private List<String> missingFields;
    private List<String> warnings;
}
