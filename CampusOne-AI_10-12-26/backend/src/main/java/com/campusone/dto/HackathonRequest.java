package com.campusone.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class HackathonRequest {
    @NotBlank @Size(max = 200)
    private String name;
    @NotNull @Min(2000) @Max(2100)
    private Integer year;
    @Size(max = 300)
    private String projectTitle;
    @Pattern(regexp = "WINNER|RUNNER_UP|PARTICIPANT|OTHER")
    private String achievementType = "PARTICIPANT";
}
