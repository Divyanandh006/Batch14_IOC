package com.campusone.controller;

import com.campusone.dto.*;
import com.campusone.entity.*;
import com.campusone.repository.*;
import com.campusone.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/staff")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('STAFF','HOD')")
public class StaffController {

    private final CurrentUserService currentUserService;
    private final AcademicService academicService;
    private final StaffScopeService staffScopeService;
    private final ContentService contentService;
    private final TimetableService timetableService;
    private final StaffAssistantService assistantService;
    private final AnalyticsService analyticsService;
    private final StudentProfileService studentProfileService;
    private final SubjectRepository subjectRepository;
    private final StaffSubjectAssignmentRepository subjectAssignmentRepository;
    private final StaffClassAssignmentRepository classAssignmentRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final DepartmentAccessService departmentAccessService;

    /** STAFF or HOD — HODs get full staff functionality scoped to their home department. */
    private User staff() {
        User u = currentUserService.current();
        if (u.getRole() != Role.STAFF && u.getRole() != Role.HOD) {
            throw com.campusone.exception.ApiException.unauthorized("Insufficient privileges");
        }
        return u;
    }

    /** Staff member with effective department resolved + authorized (home dept or HOD-granted). */
    private User scopedStaff(Long departmentId) {
        User s = staff();
        departmentAccessService.applyStaffScope(s, departmentId);
        return s;
    }

    // ---------- Overview ----------

    @GetMapping("/overview")
    public ResponseEntity<StaffOverviewDto> overview(
            @RequestParam(required = false) Long departmentId) {
        User s = scopedStaff(departmentId);
        Department dept = s.scopeDepartment();
        Integer sem = null; // staff see all semesters by default
        List<SubjectDto> subjects = subjectAssignmentRepository.findByStaffId(s.getId()).stream()
                .map(a -> SubjectDto.builder()
                        .id(a.getSubject().getId()).code(a.getSubject().getCode())
                        .name(a.getSubject().getName()).semester(a.getSemester()).build())
                .collect(java.util.stream.Collectors.toList());
        List<String> classes = classAssignmentRepository.findByStaffId(s.getId()).stream()
                .map(c -> c.getDepartment().getCode() + " Sem" + c.getSemester() + "-" + c.getSection())
                .collect(java.util.stream.Collectors.toList());
        StaffProfile sp = null;
        return ResponseEntity.ok(StaffOverviewDto.builder()
                .id(s.getId()).name(s.getName()).email(s.getEmail())
                .departmentName(dept != null ? dept.getName() : null)
                .departmentCode(dept != null ? dept.getCode() : null)
                .designation(sp != null ? sp.getDesignation() : null)
                .assignedSubjects(subjects)
                .assignedClasses(classes)
                .totalStudentsInScope(staffScopeService.scopedStudents(s).size())
                .recentAnnouncements(contentService.visibleAnnouncements(s, sem).stream().limit(5).toList())
                .upcomingEvents(contentService.upcomingEvents(s).stream().limit(5).toList())
                .build());
    }

    // ---------- Student management ----------

    @GetMapping("/students")
    public ResponseEntity<Page<StudentRowDto>> students(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(academicService.staffStudentList(scopedStaff(departmentId), search, semester, subjectId, page, size));
    }

    @GetMapping("/students/{id}")
    public ResponseEntity<StudentProfileDto> studentProfile(@PathVariable Long id,
                                                           @RequestParam(required = false) Long departmentId) {
        User student = staffScopeService.requireScopedStudent(scopedStaff(departmentId), id);
        return ResponseEntity.ok(studentProfileService.getProfile(student));
    }

    @GetMapping("/students/{id}/attendance")
    public ResponseEntity<List<AttendanceRecordDto>> studentAttendance(@PathVariable Long id,
                                                                     @RequestParam(required = false) Long departmentId) {
        User student = staffScopeService.requireScopedStudent(scopedStaff(departmentId), id);
        return ResponseEntity.ok(academicService.attendanceDetail(student, null, null));
    }

    @GetMapping("/students/{id}/marks")
    public ResponseEntity<List<SubjectMarksDto>> studentMarks(@PathVariable Long id,
                                                             @RequestParam(required = false) Integer semester,
                                                             @RequestParam(required = false) Long departmentId) {
        User student = staffScopeService.requireScopedStudent(scopedStaff(departmentId), id);
        return ResponseEntity.ok(academicService.marksForSemester(student, semester));
    }

    // ---------- Attendance management ----------

    @GetMapping("/attendance/roster")
    public ResponseEntity<List<Map<String, Object>>> attendanceRoster(
            @RequestParam Long subjectId, @RequestParam String date, @RequestParam String period,
            @RequestParam(required = false) Long departmentId) {
        User s = scopedStaff(departmentId);
        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> com.campusone.exception.ApiException.notFound("Subject not found"));
        if (!staffScopeService.canTeachSubject(s, subjectId, null)) {
            throw com.campusone.exception.ApiException.unauthorized("Not assigned to this subject");
        }
        List<User> students = staffScopeService.scopedStudents(s);
        return ResponseEntity.ok(students.stream().map(u -> {
            Map<String, Object> row = new java.util.LinkedHashMap<>();
            row.put("studentId", u.getId());
            row.put("name", u.getName());
            row.put("email", u.getEmail());
            return row;
        }).collect(java.util.stream.Collectors.toList()));
    }

    @PostMapping("/attendance")
    public ResponseEntity<Void> markAttendance(@Valid @RequestBody MarkAttendanceRequest req,
                                               @RequestParam(required = false) Long departmentId) {
        academicService.markAttendance(scopedStaff(departmentId), req);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/attendance/summary")
    public ResponseEntity<List<AttendanceSummaryDto>> attendanceSummary(@RequestParam Long studentId,
                                                                      @RequestParam(required = false) Long departmentId) {
        User student = staffScopeService.requireScopedStudent(scopedStaff(departmentId), studentId);
        return ResponseEntity.ok(academicService.attendanceSummary(student));
    }

    // ---------- Marks management ----------

    @GetMapping("/subjects")
    public ResponseEntity<List<SubjectDto>> mySubjects() {
        User s = staff();
        return ResponseEntity.ok(subjectAssignmentRepository.findByStaffId(s.getId()).stream()
                .map(a -> SubjectDto.builder()
                        .id(a.getSubject().getId()).code(a.getSubject().getCode())
                        .name(a.getSubject().getName()).semester(a.getSemester()).build())
                .collect(java.util.stream.Collectors.toList()));
    }

    /** All active subjects in the staff member's department (for timetable pickers). */
    @GetMapping("/subjects/all")
    public ResponseEntity<List<SubjectDto>> departmentSubjects(
            @RequestParam(required = false) Long departmentId) {
        User s = scopedStaff(departmentId);
        Department dept = s.scopeDepartment();
        if (dept == null) return ResponseEntity.ok(List.of());
        return ResponseEntity.ok(subjectRepository.findByDepartmentId(dept.getId()).stream()
                .filter(Subject::isActive)
                .map(sub -> SubjectDto.builder()
                        .id(sub.getId()).code(sub.getCode()).name(sub.getName())
                        .semester(sub.getSemester()).build())
                .collect(java.util.stream.Collectors.toList()));
    }

    @GetMapping("/marks/grid")
    public ResponseEntity<List<Map<String, Object>>> marksGrid(
            @RequestParam Long subjectId, @RequestParam Integer semester,
            @RequestParam(required = false) Integer admissionYear,
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(academicService.marksGrid(scopedStaff(departmentId), subjectId, semester, admissionYear));
    }

    @PostMapping("/marks")
    public ResponseEntity<Void> saveMarks(@Valid @RequestBody SaveMarksRequest req,
                                          @RequestParam(required = false) Long departmentId) {
        academicService.saveMarks(scopedStaff(departmentId), req);
        return ResponseEntity.noContent().build();
    }

    // ---------- Content ----------

    @PostMapping("/announcements")
    public ResponseEntity<AnnouncementDto> publishAnnouncement(@Valid @RequestBody AnnouncementRequest req,
                                                              @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(contentService.publishAnnouncement(scopedStaff(departmentId), req));
    }

    @PostMapping("/materials")
    public ResponseEntity<StudyMaterialDto> uploadMaterial(
            @RequestParam("file") MultipartFile file,
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam("departmentId") Long departmentId,
            @RequestParam("semester") Integer semester,
            @RequestParam(value = "subjectId", required = false) Long subjectId) {
        return ResponseEntity.ok(contentService.uploadMaterial(
                scopedStaff(departmentId), title, description, departmentId, semester, subjectId, file));
    }

    @GetMapping("/materials/mine")
    public ResponseEntity<List<StudyMaterialDto>> myMaterials() {
        return ResponseEntity.ok(contentService.staffMaterials(staff()));
    }

    @DeleteMapping("/materials/{id}")
    public ResponseEntity<Void> deleteMaterial(@PathVariable Long id) {
        contentService.deleteMaterial(staff(), id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/announcements/{id}")
    public ResponseEntity<Void> deleteAnnouncement(@PathVariable Long id,
                                                   @RequestParam(required = false) Long departmentId) {
        contentService.deleteAnnouncement(scopedStaff(departmentId), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/announcements")
    public ResponseEntity<List<AnnouncementDto>> announcements(
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(contentService.visibleAnnouncements(scopedStaff(departmentId), null));
    }

    @GetMapping("/events")
    public ResponseEntity<List<CampusEventDto>> events(
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(contentService.upcomingEvents(scopedStaff(departmentId)));
    }

    @GetMapping("/timetable")
    public ResponseEntity<List<TimetableEntryDto>> timetable(@RequestParam(required = false) Integer semester,
                                                           @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(timetableService.forStudentOrStaff(scopedStaff(departmentId), semester));
    }

    // ---------- Staff profile ----------

    @GetMapping("/profile")
    public ResponseEntity<Map<String, Object>> myProfile() {
        return ResponseEntity.ok(staffProfileService.getProfile(staff()));
    }

    @PutMapping("/profile")
    public ResponseEntity<Map<String, Object>> updateMyProfile(@Valid @RequestBody StaffProfileUpdateRequest req) {
        return ResponseEntity.ok(staffProfileService.updateProfile(staff(), req));
    }

    // ---------- Assistant ----------

    @PostMapping("/assistant")
    public ResponseEntity<AssistantResponse> assistant(@RequestBody AssistantRequest req,
                                                       @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(assistantService.ask(scopedStaff(departmentId), req.getQuestion()));
    }

    // ---------- Analytics ----------

    @GetMapping("/analytics/academic")
    public ResponseEntity<Map<String, Object>> academicAnalytics(
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(analyticsService.academicAnalytics(scopedStaff(departmentId)));
    }

    @GetMapping("/analytics/placement")
    public ResponseEntity<Map<String, Object>> placementAnalytics(
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(analyticsService.placementAnalytics(scopedStaff(departmentId)));
    }

    // ---------- Placement intelligence ----------

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    @GetMapping("/placement/students")
    public ResponseEntity<Page<StudentRowDto>> placementStudents(
            @RequestParam(required = false) String primaryDomain,
            @RequestParam(required = false) String secondaryDomain,
            @RequestParam(required = false) String skill,
            @RequestParam(required = false) Boolean hasResume,
            @RequestParam(required = false) Boolean hasLeetcode,
            @RequestParam(required = false) Boolean hasHackathon,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Long departmentId) {
        // reuse scoped list then filter by profile fields
        List<User> scoped = staffScopeService.scopedStudents(scopedStaff(departmentId));
        var filtered = scoped.stream().filter(u -> {
            var pOpt = studentProfileRepository.findByUserId(u.getId());
            if (pOpt.isEmpty()) return false;
            var p = pOpt.get();
            if (primaryDomain != null && (p.getPrimaryDomain() == null
                    || !p.getPrimaryDomain().toLowerCase().contains(primaryDomain.toLowerCase()))) return false;
            if (secondaryDomain != null && (p.getSecondaryDomain() == null
                    || !p.getSecondaryDomain().toLowerCase().contains(secondaryDomain.toLowerCase()))) return false;
            if (hasResume != null && hasResume != (p.getResumePath() != null)) return false;
            if (hasLeetcode != null && hasLeetcode != (p.getLeetcodeUsername() != null)) return false;
            if (hasHackathon != null) {
                boolean has = hackathonRepository.countByStudentId(u.getId()) > 0;
                if (hasHackathon != has) return false;
            }
            if (skill != null && !skill.isBlank()) {
                boolean has = skillRepository.findByStudentId(u.getId()).stream()
                        .anyMatch(s -> s.getSkill().toLowerCase().contains(skill.toLowerCase()));
                if (!has) return false;
            }
            return true;
        }).toList();
        int from = Math.min(page * size, filtered.size());
        int to = Math.min(from + size, filtered.size());
        List<StudentRowDto> rows = filtered.subList(from, to).stream()
                .map(u -> StudentRowDto.builder()
                        .id(u.getId()).name(u.getName()).email(u.getEmail())
                        .departmentName(u.getDepartment() != null ? u.getDepartment().getName() : null)
                        .admissionYear(u.getAdmissionYear())
                        .semester(studentProfileRepository.findByUserId(u.getId())
                                .map(StudentProfile::getCurrentSemester).orElse(null))
                        .primaryDomain(studentProfileRepository.findByUserId(u.getId())
                                .map(StudentProfile::getPrimaryDomain).orElse(null))
                        .resumeAvailable(studentProfileRepository.findByUserId(u.getId())
                                .map(p -> p.getResumePath() != null).orElse(false))
                        .build())
                .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(new org.springframework.data.domain.PageImpl<>(rows,
                org.springframework.data.domain.PageRequest.of(page, size), filtered.size()));
    }

    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository skillRepository;
    private final HackathonRepository hackathonRepository;
    private final FileStorageService fileStorageService;
    private final TimetableOcrService timetableOcrService;
    private final StaffProfileService staffProfileService;

    @PostMapping("/uploads")
    public ResponseEntity<Map<String, String>> upload(@RequestParam("file") MultipartFile file) {
        String path = fileStorageService.save(file, "attachments/" + staff().getId());
        return ResponseEntity.ok(Map.of("path", path, "fileName", file.getOriginalFilename()));
    }

    // ---------- Class roster (attendance / marks selection) ----------

    @GetMapping("/class/roster")
    public ResponseEntity<List<RosterStudentDto>> classRoster(
            @RequestParam(required = false) Integer admissionYear,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(academicService.classRoster(scopedStaff(departmentId), admissionYear, semester));
    }

    // ---------- Reference data ----------

    /** Departments this staff member can operate in (home + HOD-granted). */
    @GetMapping("/departments")
    public ResponseEntity<List<Map<String, Object>>> departments() {
        User s = staff();
        return ResponseEntity.ok(departmentAccessService.accessibleDepartments(s).stream()
                .filter(Department::isActive)
                .map(d -> {
                    Map<String, Object> m = new java.util.LinkedHashMap<String, Object>();
                    m.put("id", d.getId());
                    m.put("code", d.getCode());
                    m.put("name", d.getName());
                    m.put("home", s.getDepartment() != null && s.getDepartment().getId().equals(d.getId()));
                    return m;
                })
                .collect(java.util.stream.Collectors.toList()));
    }

    // ---------- Faculty options (for timetable substitute/assignee pickers) ----------

    @GetMapping("/faculty")
    public ResponseEntity<List<Map<String, Object>>> faculty(
            @RequestParam(required = false) Long departmentId) {
        User s = scopedStaff(departmentId);
        Department dept = s.scopeDepartment();
        if (dept == null) return ResponseEntity.ok(List.of());
        return ResponseEntity.ok(userRepository
                .findByRoleAndDepartmentIdOrderByName(Role.STAFF, dept.getId()).stream()
                .map(u -> Map.<String, Object>of("id", u.getId(), "name", u.getName(), "email", u.getEmail()))
                .collect(java.util.stream.Collectors.toList()));
    }

    // ---------- Batch class attendance ----------

    @PostMapping("/attendance/batch")
    public ResponseEntity<Void> markClassAttendance(@Valid @RequestBody BatchAttendanceRequest req,
                                                    @RequestParam(required = false) Long departmentId) {
        academicService.markClassAttendance(scopedStaff(departmentId), req);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/attendance/history")
    public ResponseEntity<List<Map<String, Object>>> attendanceHistory(
            @RequestParam(required = false) Integer admissionYear,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(academicService.attendanceHistory(scopedStaff(departmentId), admissionYear, semester,
                subjectId,
                from != null && !from.isBlank() ? LocalDate.parse(from) : null,
                to != null && !to.isBlank() ? LocalDate.parse(to) : null));
    }

    // ---------- Timetable management (staff, own department) ----------

    @PostMapping("/timetable")
    public ResponseEntity<TimetableEntryDto> createTimetable(@Valid @RequestBody TimetableEntryRequest req,
                                                           @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(timetableService.createForStaff(scopedStaff(departmentId), req));
    }

    @PutMapping("/timetable/{id}")
    public ResponseEntity<TimetableEntryDto> updateTimetable(@PathVariable Long id,
                                                             @Valid @RequestBody TimetableEntryRequest req,
                                                             @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(timetableService.updateForStaff(scopedStaff(departmentId), id, req));
    }

    @DeleteMapping("/timetable/{id}")
    public ResponseEntity<Void> deleteTimetable(@PathVariable Long id,
                                                @RequestParam(required = false) Long departmentId) {
        timetableService.deleteForStaff(scopedStaff(departmentId), id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/timetable")
    public ResponseEntity<Map<String, Object>> deleteAllTimetable(
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String section,
            @RequestParam(required = false) Long departmentId) {
        timetableService.deleteAllForStaff(scopedStaff(departmentId), semester, section);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @PostMapping("/timetable/bulk")
    public ResponseEntity<List<Map<String, Object>>> bulkTimetable(
            @RequestBody List<TimetableEntryRequest> entries,
            @RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(timetableService.bulkCreate(scopedStaff(departmentId), entries));
    }

    @PostMapping("/timetable/ocr")
    public ResponseEntity<OcrTimetableResult> ocrTimetable(
            @RequestParam("file") MultipartFile file,
            @RequestParam("departmentId") Long departmentId) {
        User s = scopedStaff(departmentId);
        return ResponseEntity.ok(timetableOcrService.extract(file, departmentId));
    }
}
