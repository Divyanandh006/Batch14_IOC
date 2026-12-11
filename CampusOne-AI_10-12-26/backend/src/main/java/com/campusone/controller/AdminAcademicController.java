package com.campusone.controller;

import com.campusone.dto.*;
import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.*;
import com.campusone.service.ContentService;
import com.campusone.service.StaffScopeService;
import com.campusone.service.TimetableService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Admin management of academic structure: subjects, timetable, events,
 * staff subject/class assignments.
 */
@RestController
@RequestMapping("/api/admin/academic")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminAcademicController {

    private final SubjectRepository subjectRepository;
    private final TimetableService timetableService;
    private final ContentService contentService;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final StaffSubjectAssignmentRepository subjectAssignmentRepository;
    private final StaffClassAssignmentRepository classAssignmentRepository;

    // ---------- Subjects ----------

    @GetMapping("/subjects")
    public ResponseEntity<List<SubjectDto>> subjects(@RequestParam(required = false) Long departmentId) {
        List<Subject> list = departmentId != null
                ? subjectRepository.findByDepartmentId(departmentId)
                : subjectRepository.findAll();
        return ResponseEntity.ok(list.stream().map(this::toSubject).toList());
    }

    @PostMapping("/subjects")
    public ResponseEntity<SubjectDto> createSubject(@RequestBody SubjectRequest req) {
        Department dept = departmentRepository.findById(req.getDepartmentId())
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        if (subjectRepository.findByCodeIgnoreCase(req.getCode()).isPresent()) {
            throw ApiException.conflict("Subject code already exists");
        }
        Subject s = subjectRepository.save(Subject.builder()
                .code(req.getCode().toUpperCase()).name(req.getName())
                .department(dept).semester(req.getSemester()).active(true).build());
        return ResponseEntity.ok(toSubject(s));
    }

    @PutMapping("/subjects/{id}")
    public ResponseEntity<SubjectDto> updateSubject(@PathVariable Long id, @RequestBody SubjectRequest req) {
        Subject s = subjectRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Subject not found"));
        s.setCode(req.getCode().toUpperCase());
        s.setName(req.getName());
        s.setSemester(req.getSemester());
        return ResponseEntity.ok(toSubject(subjectRepository.save(s)));
    }

    @DeleteMapping("/subjects/{id}")
    public ResponseEntity<Void> deleteSubject(@PathVariable Long id) {
        Subject s = subjectRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Subject not found"));
        s.setActive(false);
        subjectRepository.save(s);
        return ResponseEntity.noContent().build();
    }

    // ---------- Timetable ----------

    @GetMapping("/timetable")
    public ResponseEntity<List<TimetableEntryDto>> timetable(
            @RequestParam Long departmentId, @RequestParam Integer semester) {
        return ResponseEntity.ok(timetableService.forDepartment(departmentId, semester));
    }

    @PostMapping("/timetable")
    public ResponseEntity<TimetableEntryDto> createTimetable(@Valid @RequestBody TimetableEntryRequest req,
                                                             @AuthenticationPrincipal UserDetails admin) {
        User u = userRepository.findByEmail(admin.getUsername()).orElseThrow();
        return ResponseEntity.ok(timetableService.create(u, req));
    }

    @PutMapping("/timetable/{id}")
    public ResponseEntity<TimetableEntryDto> updateTimetable(@PathVariable Long id,
                                                             @Valid @RequestBody TimetableEntryRequest req,
                                                             @AuthenticationPrincipal UserDetails admin) {
        User u = userRepository.findByEmail(admin.getUsername()).orElseThrow();
        return ResponseEntity.ok(timetableService.update(u, id, req));
    }

    @DeleteMapping("/timetable/{id}")
    public ResponseEntity<Void> deleteTimetable(@PathVariable Long id) {
        timetableService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/timetable")
    public ResponseEntity<Map<String, Object>> deleteAllTimetable(
            @RequestParam Long departmentId,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String section) {
        timetableService.deleteAll(departmentId, semester, section);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @PostMapping("/timetable/bulk")
    public ResponseEntity<List<Map<String, Object>>> bulkTimetable(
            @RequestBody List<TimetableEntryRequest> entries,
            @AuthenticationPrincipal UserDetails admin) {
        User u = userRepository.findByEmail(admin.getUsername()).orElseThrow();
        return ResponseEntity.ok(timetableService.bulkCreate(u, entries));
    }

    // ---------- Events ----------

    @GetMapping("/events")
    public ResponseEntity<List<CampusEventDto>> events() {
        return ResponseEntity.ok(contentService.allUpcoming());
    }

    @PostMapping("/events")
    public ResponseEntity<CampusEventDto> createEvent(@Valid @RequestBody CampusEventRequest req,
                                                      @AuthenticationPrincipal UserDetails admin) {
        User u = userRepository.findByEmail(admin.getUsername()).orElseThrow();
        return ResponseEntity.ok(contentService.createEvent(u, req));
    }

    // ---------- Staff assignments ----------

    @GetMapping("/staff/{staffId}/assignments")
    public ResponseEntity<Map<String, Object>> staffAssignments(@PathVariable Long staffId) {
        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> ApiException.notFound("Staff not found"));
        var subjects = subjectAssignmentRepository.findByStaffId(staffId).stream()
                .map(a -> Map.of("subjectId", a.getSubject().getId(), "code", a.getSubject().getCode(),
                        "name", a.getSubject().getName(), "semester", a.getSemester()))
                .toList();
        var classes = classAssignmentRepository.findByStaffId(staffId).stream()
                .map(c -> Map.of("departmentId", c.getDepartment().getId(),
                        "departmentCode", c.getDepartment().getCode(),
                        "semester", c.getSemester(), "section", c.getSection()))
                .toList();
        return ResponseEntity.ok(Map.of("subjects", subjects, "classes", classes));
    }

    @PostMapping("/staff/{staffId}/subject-assignments")
    public ResponseEntity<Void> assignSubject(@PathVariable Long staffId,
                                              @RequestBody SubjectAssignmentRequest req) {
        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> ApiException.notFound("Staff not found"));
        Subject subject = subjectRepository.findById(req.getSubjectId())
                .orElseThrow(() -> ApiException.notFound("Subject not found"));
        if (!subjectAssignmentRepository.existsByStaffIdAndSubjectIdAndSemester(
                staffId, req.getSubjectId(), req.getSemester())) {
            subjectAssignmentRepository.save(StaffSubjectAssignment.builder()
                    .staff(staff).subject(subject).semester(req.getSemester())
                    .section(req.getSection()).build());
        }
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/staff/{staffId}/subject-assignments/{subjectId}/{semester}")
    public ResponseEntity<Void> unassignSubject(@PathVariable Long staffId, @PathVariable Long subjectId,
                                                @PathVariable Integer semester) {
        subjectAssignmentRepository.deleteByStaffIdAndSubjectIdAndSemester(staffId, subjectId, semester);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/staff/{staffId}/class-assignments")
    public ResponseEntity<Void> assignClass(@PathVariable Long staffId,
                                            @RequestBody ClassAssignmentRequest req) {
        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> ApiException.notFound("Staff not found"));
        Department dept = departmentRepository.findById(req.getDepartmentId())
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        classAssignmentRepository.save(StaffClassAssignment.builder()
                .staff(staff).department(dept).semester(req.getSemester())
                .section(req.getSection() != null ? req.getSection() : "A").build());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/staff/{staffId}/class-assignments")
    public ResponseEntity<Void> clearClassAssignments(@PathVariable Long staffId) {
        classAssignmentRepository.deleteByStaffId(staffId);
        return ResponseEntity.noContent().build();
    }

    private SubjectDto toSubject(Subject s) {
        return SubjectDto.builder()
                .id(s.getId()).code(s.getCode()).name(s.getName()).semester(s.getSemester()).build();
    }
}
