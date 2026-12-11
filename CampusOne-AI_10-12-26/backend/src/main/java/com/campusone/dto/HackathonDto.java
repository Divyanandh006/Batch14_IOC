package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class HackathonDto {
    private Long id;
    private String name;
    private Integer year;
    private String projectTitle;
    private String achievementType;
    private boolean hasCertificate;
}
