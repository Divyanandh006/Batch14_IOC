package com.campusone.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class StaffOverviewDto {
    private Long id;
    private String name;
    private String email;
    private String departmentName;
    private String departmentCode;
    private String designation;
    private List<SubjectDto> assignedSubjects;
    private List<String> assignedClasses;
    private long totalStudentsInScope;
    private List<AnnouncementDto> recentAnnouncements;
    private List<CampusEventDto> upcomingEvents;
}
