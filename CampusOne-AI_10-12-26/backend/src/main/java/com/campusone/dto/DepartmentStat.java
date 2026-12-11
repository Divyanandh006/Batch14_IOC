package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DepartmentStat {
    private Long departmentId;
    private String code;
    private String name;
    private long userCount;
}
