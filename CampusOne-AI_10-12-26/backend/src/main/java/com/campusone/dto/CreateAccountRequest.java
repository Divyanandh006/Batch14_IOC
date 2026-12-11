package com.campusone.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.util.List;

@Data
public class CreateAccountRequest {

    @NotBlank
    @Size(max = 150)
    private String name;

    @NotBlank
    @Pattern(regexp = "STUDENT|STAFF|HOD", message = "Role must be STUDENT, STAFF or HOD")
    private String role;

    @NotBlank
    private String departmentCode;

    private String initial; // optional; derived from name if absent

    @Min(2000)
    @Max(2100)
    private Integer admissionYear; // required for STUDENT

    private Boolean sendEmail;
}
