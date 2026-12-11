package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDateTime;

@Data
@Builder
public class CampusEventDto {
    private Long id;
    private String title;
    private String description;
    private String departmentName;
    private LocalDateTime eventDate;
    private String venue;
    private Instant createdAt;
}
