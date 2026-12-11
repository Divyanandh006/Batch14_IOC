package com.campusone.service;

import com.campusone.dto.*;
import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class TimetableService {

    private final TimetableRepository timetableRepository;
    private final DepartmentRepository departmentRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;

    public List<TimetableEntryDto> forDepartment(Long departmentId, Integer semester) {
        if (semester != null) {
            return timetableRepository.findByDepartmentIdAndSemester(departmentId, semester).stream()
                    .map(this::toDto).collect(Collectors.toList());
        }
        return timetableRepository.findByDepartmentId(departmentId).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    public List<TimetableEntryDto> forStudentOrStaff(User viewer, Integer semester) {
        if (viewer.scopeDepartment() == null) return List.of();
        if ((viewer.getRole() == Role.STAFF || viewer.getRole() == Role.HOD) && semester == null) {
            // staff see all semesters for their department unless filtered
            return timetableRepository.findByDepartmentId(viewer.scopeDepartment().getId()).stream()
                    .map(this::toDto).collect(Collectors.toList());
        }
        Integer sem = semester != null ? semester : resolveSemester(viewer);
        return timetableRepository
                .findByDepartmentIdAndSemester(viewer.scopeDepartment().getId(), sem).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    public List<TimetableEntryDto> forStaffFaculty(User faculty) {
        return timetableRepository.findByFacultyId(faculty.getId()).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    public List<TimetableEntryDto> todayFor(User viewer) {
        String today = java.time.LocalDate.now().getDayOfWeek().name().substring(0, 3).toUpperCase();
        String day = switch (today) {
            case "MON" -> "MON"; case "TUE" -> "TUE"; case "WED" -> "WED";
            case "THU" -> "THU"; case "FRI" -> "FRI"; case "SAT" -> "SAT"; default -> "SUN";
        };
        Integer sem = resolveSemester(viewer);
        if (viewer.scopeDepartment() == null) return List.of();
        return timetableRepository
                .findByDepartmentIdAndSemesterAndDayOfWeek(viewer.scopeDepartment().getId(), sem, day).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    private Integer resolveSemester(User u) {
        if (u.getRole() == Role.STUDENT) {
            return studentProfileRepository.findByUserId(u.getId())
                    .map(StudentProfile::getCurrentSemester).orElse(1);
        }
        return 1;
    }

    @Transactional
    public TimetableEntryDto create(User actor, TimetableEntryRequest req) {
        TimetableEntry e = buildAndValidate(req, null);
        e = timetableRepository.save(e);
        return toDto(e);
    }

    /** Staff variant: department is forced to the staff member's own department. */
    @Transactional
    public TimetableEntryDto createForStaff(User staff, TimetableEntryRequest req) {
        if (staff.scopeDepartment() == null) {
            throw ApiException.badRequest("Staff account has no department assigned");
        }
        req.setDepartmentId(staff.scopeDepartment().getId());
        TimetableEntry e = buildAndValidate(req, null);
        e = timetableRepository.save(e);
        return toDto(e);
    }

    /** Bulk save (e.g. confirmed OCR rows). Per-row errors are collected, not thrown. */
    @Transactional
    public List<Map<String, Object>> bulkCreate(User actor, List<TimetableEntryRequest> requests) {
        List<Map<String, Object>> results = new java.util.ArrayList<>();
        int i = 0;
        for (TimetableEntryRequest req : requests) {
            Map<String, Object> row = new java.util.LinkedHashMap<>();
            row.put("index", i);
            try {
                TimetableEntryDto dto = create(actor, req);
                row.put("success", true);
                row.put("entry", dto);
            } catch (ApiException e) {
                row.put("success", false);
                row.put("error", e.getMessage());
            }
            results.add(row);
            i++;
        }
        return results;
    }

    @Transactional
    public TimetableEntryDto update(User actor, Long id, TimetableEntryRequest req) {
        TimetableEntry e = timetableRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Timetable entry not found"));
        applyRequest(e, req);
        e = timetableRepository.save(e);
        return toDto(e);
    }

    /** Staff may only edit entries inside their own department. */
    @Transactional
    public TimetableEntryDto updateForStaff(User staff, Long id, TimetableEntryRequest req) {
        TimetableEntry e = timetableRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Timetable entry not found"));
        if (staff.scopeDepartment() == null
                || !e.getDepartment().getId().equals(staff.scopeDepartment().getId())) {
            throw ApiException.unauthorized("Entry is outside your department");
        }
        return update(staff, id, req);
    }

    @Transactional
    public void delete(Long id) {
        timetableRepository.deleteById(id);
    }

    @Transactional
    public void deleteForStaff(User staff, Long id) {
        TimetableEntry e = timetableRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Timetable entry not found"));
        if (staff.scopeDepartment() == null
                || !e.getDepartment().getId().equals(staff.scopeDepartment().getId())) {
            throw ApiException.unauthorized("Entry is outside your department");
        }
        timetableRepository.deleteById(id);
    }

    /** Delete an entire timetable (department + semester + optional section). */
    @Transactional
    public int deleteAll(Long departmentId, Integer semester, String section) {
        timetableRepository.deleteByDepartmentSemesterSection(departmentId, semester,
                section == null || section.isBlank() ? null : section.trim());
        return 0; // count not reliably returned by bulk delete; caller may re-query
    }

    @Transactional
    public int deleteAllForStaff(User staff, Integer semester, String section) {
        if (staff.scopeDepartment() == null) {
            throw ApiException.badRequest("Staff account has no department assigned");
        }
        deleteAll(staff.scopeDepartment().getId(), semester, section);
        return 0;
    }

    private TimetableEntry buildAndValidate(TimetableEntryRequest req, Long excludeId) {
        TimetableEntry e = new TimetableEntry();
        applyRequest(e, req);
        validateTimes(e);
        checkOverlap(e, excludeId);
        return e;
    }

    private void applyRequest(TimetableEntry e, TimetableEntryRequest req) {
        Department dept = departmentRepository.findById(req.getDepartmentId())
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        Subject subject = subjectRepository.findById(req.getSubjectId())
                .orElseThrow(() -> ApiException.notFound("Subject not found"));
        User faculty = req.getFacultyId() != null
                ? userRepository.findById(req.getFacultyId())
                        .orElseThrow(() -> ApiException.notFound("Faculty not found")) : null;
        User substitute = req.getSubstituteFacultyId() != null
                ? userRepository.findById(req.getSubstituteFacultyId())
                        .orElseThrow(() -> ApiException.notFound("Substitute faculty not found")) : null;
        e.setDepartment(dept);
        e.setSemester(req.getSemester());
        e.setSection(req.getSection());
        e.setDayOfWeek(req.getDayOfWeek());
        e.setStartTime(req.getStartTime());
        e.setEndTime(req.getEndTime());
        e.setSubject(subject);
        e.setFaculty(faculty);
        e.setSubstituteFaculty(substitute);
        e.setPeriod(req.getPeriod());
        e.setClassroom(req.getClassroom());
        validateTimes(e);
        checkOverlap(e, e.getId());
    }

    private void validateTimes(TimetableEntry e) {
        if (e.getEndTime() == null || e.getStartTime() == null
                || !e.getEndTime().isAfter(e.getStartTime())) {
            throw ApiException.badRequest("End time must be after start time");
        }
    }

    private void checkOverlap(TimetableEntry e, Long excludeId) {
        long overlaps = timetableRepository.countOverlapping(
                e.getDepartment().getId(), e.getSemester(), e.getSection(),
                e.getDayOfWeek(), e.getStartTime(), e.getEndTime(), excludeId);
        if (overlaps > 0) {
            throw ApiException.conflict(
                    "Overlapping timetable entry already exists for " + e.getDayOfWeek()
                            + " " + e.getStartTime() + "-" + e.getEndTime());
        }
    }

    private TimetableEntryDto toDto(TimetableEntry e) {
        return TimetableEntryDto.builder()
                .id(e.getId()).dayOfWeek(e.getDayOfWeek())
                .startTime(e.getStartTime()).endTime(e.getEndTime())
                .subjectCode(e.getSubject().getCode()).subjectName(e.getSubject().getName())
                .subjectId(e.getSubject().getId())
                .facultyId(e.getFaculty() != null ? e.getFaculty().getId() : null)
                .facultyName(e.getFaculty() != null ? e.getFaculty().getName() : null)
                .substituteFacultyId(e.getSubstituteFaculty() != null ? e.getSubstituteFaculty().getId() : null)
                .substituteFacultyName(e.getSubstituteFaculty() != null ? e.getSubstituteFaculty().getName() : null)
                .period(e.getPeriod())
                .classroom(e.getClassroom())
                .semester(e.getSemester()).section(e.getSection())
                .departmentId(e.getDepartment() != null ? e.getDepartment().getId() : null)
                .build();
    }
}
