package com.campusone.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class DepartmentDto {
    private Long id;
    private String code;
    private String name;
    private boolean active;
    private Long hodId;
    private String hodName;
    private String hodEmail;
}
