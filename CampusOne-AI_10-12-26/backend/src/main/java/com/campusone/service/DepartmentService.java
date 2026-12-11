package com.campusone.service;

import com.campusone.dto.DepartmentDto;
import com.campusone.dto.DepartmentRequest;
import com.campusone.entity.Department;
import com.campusone.exception.ApiException;
import com.campusone.entity.Role;
import com.campusone.entity.User;
import com.campusone.repository.DepartmentRepository;
import com.campusone.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<DepartmentDto> listAll() {
        return departmentRepository.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<DepartmentDto> listActive() {
        return departmentRepository.findAll().stream()
                .filter(Department::isActive)
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public DepartmentDto create(DepartmentRequest request) {
        String code = request.getCode().trim().toUpperCase();
        if (departmentRepository.existsByCodeIgnoreCase(code)) {
            throw ApiException.conflict("Department code '" + code + "' already exists");
        }
        Department dept = Department.builder()
                .code(code)
                .name(request.getName().trim())
                .active(request.getActive() == null || request.getActive())
                .build();
        return toDto(departmentRepository.save(dept));
    }

    @Transactional
    public DepartmentDto update(Long id, DepartmentRequest request) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        String code = request.getCode().trim().toUpperCase();
        departmentRepository.findByCodeIgnoreCase(code)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw ApiException.conflict("Department code '" + code + "' already exists");
                });
        dept.setCode(code);
        dept.setName(request.getName().trim());
        if (request.getActive() != null) {
            dept.setActive(request.getActive());
        }
        return toDto(departmentRepository.save(dept));
    }

    @Transactional
    public DepartmentDto setActive(Long id, boolean active) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        dept.setActive(active);
        return toDto(departmentRepository.save(dept));
    }

    /** Assign (or replace) the single active HOD of a department. */
    @Transactional
    public DepartmentDto assignHod(Long departmentId, Long userId) {
        Department dept = departmentRepository.findById(departmentId)
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        User hod = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (hod.getRole() != Role.HOD && hod.getRole() != Role.STAFF) {
            throw ApiException.badRequest("HOD must be a HOD or STAFF account");
        }
        // If this user already HODs another department, clear that assignment.
        departmentRepository.findAll().stream()
                .filter(d -> d.getHod() != null && d.getHod().getId().equals(userId)
                        && !d.getId().equals(departmentId))
                .forEach(d -> { d.setHod(null); departmentRepository.save(d); });
        // Demote previous HOD of this department back to STAFF.
        if (dept.getHod() != null && !dept.getHod().getId().equals(userId)) {
            User prev = dept.getHod();
            prev.setRole(Role.STAFF);
            userRepository.save(prev);
        }
        hod.setRole(Role.HOD);
        hod.setDepartment(dept);
        userRepository.save(hod);
        dept.setHod(hod);
        return toDto(departmentRepository.save(dept));
    }

    public DepartmentDto toDto(Department d) {
        DepartmentDto dto = new DepartmentDto();
        dto.setId(d.getId());
        dto.setCode(d.getCode());
        dto.setName(d.getName());
        dto.setActive(d.isActive());
        if (d.getHod() != null) {
            dto.setHodId(d.getHod().getId());
            dto.setHodName(d.getHod().getName());
            dto.setHodEmail(d.getHod().getEmail());
        }
        return dto;
    }
}
