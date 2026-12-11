package com.campusone.service;

import com.campusone.dto.*;
import com.campusone.entity.*;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final AccountCreationHistoryRepository historyRepository;
    private final AdminActivityLogRepository activityLogRepository;

    @Transactional(readOnly = true)
    public DashboardStats getStats() {
        long students = userRepository.countByRole(Role.STUDENT);
        long staff = userRepository.countByRole(Role.STAFF);
        long depts = departmentRepository.count();
        long active = userRepository.countByAccountStatus(AccountStatus.ACTIVE);
        long total = userRepository.count();

        Instant startOfDay = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
        long createdToday = userRepository.countCreatedSince(startOfDay);

        List<DepartmentStat> deptStats = departmentRepository.findAll().stream()
                .map(d -> DepartmentStat.builder()
                        .departmentId(d.getId())
                        .code(d.getCode())
                        .name(d.getName())
                        .userCount(userRepository.countByDepartmentId(d.getId()))
                        .build())
                .toList();

        List<UserDto> recent = userRepository.findTop10ByOrderByCreatedAtDesc().stream()
                .map(this::toUserDto)
                .toList();

        List<ActivityLogDto> activities = activityLogRepository
                .findTop10ByOrderByCreatedAtDesc().stream()
                .map(l -> ActivityLogDto.builder()
                        .id(l.getId())
                        .adminEmail(l.getAdminEmail())
                        .action(l.getAction())
                        .details(l.getDetails())
                        .createdAt(l.getCreatedAt() != null ? l.getCreatedAt().toString() : null)
                        .build())
                .toList();

        return DashboardStats.builder()
                .totalStudents(students)
                .totalStaff(staff)
                .totalDepartments(depts)
                .activeAccounts(active)
                .totalAccounts(total)
                .accountsCreatedToday(createdToday)
                .successfulCreations(historyRepository.countByStatus("SUCCESS"))
                .failedCreations(historyRepository.countByStatus("FAILED"))
                .departmentStats(deptStats)
                .recentAccounts(recent)
                .recentActivities(activities)
                .build();
    }

    private UserDto toUserDto(User u) {
        UserDto dto = new UserDto();
        dto.setId(u.getId());
        dto.setName(u.getName());
        dto.setEmail(u.getEmail());
        dto.setRole(u.getRole().name());
        if (u.getDepartment() != null) {
            dto.setDepartmentCode(u.getDepartment().getCode());
            dto.setDepartmentName(u.getDepartment().getName());
        }
        dto.setAccountStatus(u.getAccountStatus().name());
        dto.setCreatedAt(u.getCreatedAt());
        return dto;
    }
}
