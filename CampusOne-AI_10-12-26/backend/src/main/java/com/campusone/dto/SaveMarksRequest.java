package com.campusone.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class SaveMarksRequest {
    @NotNull
    private Long subjectId;
    @NotNull
    private Integer semester;
    private String type; // INTERNAL or SEMESTER
    private String assessment; // required for INTERNAL e.g. "Internal 1"
    private List<Entry> entries;

    @Data
    public static class Entry {
        @NotNull
        private Long studentId;
        private BigDecimal marks;
        private BigDecimal maxMarks;
    }
}
