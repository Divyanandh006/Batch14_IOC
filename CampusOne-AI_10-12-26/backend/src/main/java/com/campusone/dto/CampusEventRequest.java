package com.campusone.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class CampusEventRequest {
    @NotBlank @Size(max = 200)
    private String title;
    private String description;
    private Long departmentId; // null = college-wide
    @NotNull
    private LocalDateTime eventDate;
    @Size(max = 200)
    private String venue;
}
