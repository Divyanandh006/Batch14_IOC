package com.campusone.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private Long id;
    private String name;
    private String email;
    private String role;
    private Long departmentId;
    private String departmentCode;
    private String departmentName;
    private Integer admissionYear;
    private String initial;
    private String accountStatus;
    private boolean mustChangePassword;
    private Instant createdAt;
    private Instant updatedAt;
}
