package com.campusone.dto;

import lombok.Data;

import java.util.List;

@Data
public class BulkCreateRequest {
    private List<CreateAccountRequest> accounts;
    private String source; // EXCEL or MANUAL
}
