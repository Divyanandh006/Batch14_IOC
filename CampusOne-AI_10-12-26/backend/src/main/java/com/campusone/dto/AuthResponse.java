package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AuthResponse {
    private String accessToken;
    private String refreshToken;
    private String tokenType;
    private UserInfo user;

    @Data
    @Builder
    public static class UserInfo {
        private Long id;
        private String name;
        private String email;
        private String role;
        private String departmentCode;
        private String departmentName;
        private Long departmentId;
        private Integer admissionYear;
        private boolean mustChangePassword;
    }
}
