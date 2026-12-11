package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
@Builder
public class AssistantResponse {
    private String answer;
    private String intent;
    private List<Map<String, Object>> table; // optional tabular data
    private List<String> columns;
}
