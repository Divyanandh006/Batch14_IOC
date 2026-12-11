package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class InternalMarkDto {
    private String assessment;
    private BigDecimal marks;
    private BigDecimal maxMarks;
}
