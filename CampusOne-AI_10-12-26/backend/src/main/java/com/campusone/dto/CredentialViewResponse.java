package com.campusone.dto;

import lombok.Data;

@Data
public class CredentialViewResponse {
    private Long userId;
    private String name;
    private String email;
    private String role;
    private String department;
    /** AVAILABLE | CHANGED | UNAVAILABLE */
    private String status;
    /** Decrypted initial password — present only when status == AVAILABLE. */
    private String initialPassword;
}
