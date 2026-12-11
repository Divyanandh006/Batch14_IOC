package com.campusone.dto;

import lombok.Data;

import java.util.List;
import java.util.Map;

/**
 * Result of OCR extraction from a timetable image. Rows are raw extracted
 * values plus best-effort resolved entity ids for preview/editing.
 */
@Data
public class OcrTimetableResult {
    private boolean ocrEnabled;
    private String engine;
    private List<Row> rows;
    private String warning;

    @Data
    public static class Row {
        private int rowIndex;
        private String dayOfWeek;      // MON..SUN
        private Integer period;
        private String startTime;      // HH:mm
        private String endTime;
        private String subjectCode;
        private String subjectName;
        private Long subjectId;        // resolved when possible
        private String facultyName;
        private Long facultyId;        // resolved when possible
        private String substituteName;
        private Long substituteFacultyId;
        private String classroom;
        private String section;
        private Integer semester;
        private String rawText;
        private String error;          // per-row extraction issue, if any
    }
}
