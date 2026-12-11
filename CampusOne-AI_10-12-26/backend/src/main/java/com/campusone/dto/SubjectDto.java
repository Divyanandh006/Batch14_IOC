package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SubjectDto {
    private Long id;
    private String code;
    private String name;
    private Integer semester;
}
