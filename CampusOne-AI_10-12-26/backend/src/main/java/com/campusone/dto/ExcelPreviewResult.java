package com.campusone.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExcelPreviewResult {
    private int totalRows;
    private int validRows;
    private int invalidRows;
    private List<ExcelRowResult> rows;
}
