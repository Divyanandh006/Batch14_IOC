package com.campusone.controller;

import com.campusone.dto.*;
import com.campusone.entity.User;
import com.campusone.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/student")
@RequiredArgsConstructor
@PreAuthorize("hasRole('STUDENT')")
public class StudentController {

    private final CurrentUserService currentUserService;
    private final AcademicService academicService;
    private final StudentProfileService profileService;
    private final ContentService contentService;
    private final TimetableService timetableService;
    private final StudentAssistantService assistantService;
    private final FileStorageService fileStorageService;

    @GetMapping("/overview")
    public ResponseEntity<StudentOverviewDto> overview() {
        User s = currentUserService.requireRole(com.campusone.entity.Role.STUDENT);
        StudentProfileDto profile = profileService.getProfile(s);
        Integer sem = profile.getCurrentSemester();
        return ResponseEntity.ok(StudentOverviewDto.builder()
                .id(s.getId()).name(s.getName()).email(s.getEmail())
                .departmentName(profile.getDepartmentName())
                .departmentCode(profile.getDepartmentCode())
                .admissionYear(s.getAdmissionYear())
                .currentSemester(sem)
                .attendancePercentage(academicService.attendancePct(s) >= 0 ? academicService.attendancePct(s) : null)
                .internalAverage(academicService.internalAverage(s) >= 0 ? academicService.internalAverage(s) : null)
                .arrearCount(academicService.arrearCount(s))
                .recentAnnouncements(contentService.visibleAnnouncements(s, sem).stream().limit(5).toList())
                .upcomingEvents(contentService.upcomingEvents(s).stream().limit(5).toList())
                .recentMaterials(contentService.visibleMaterials(s, sem).stream().limit(5).toList())
                .build());
    }

    @GetMapping("/attendance/summary")
    public ResponseEntity<List<AttendanceSummaryDto>> attendanceSummary() {
        return ResponseEntity.ok(academicService.attendanceSummary(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT)));
    }

    @GetMapping("/attendance")
    public ResponseEntity<List<AttendanceRecordDto>> attendance(
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String academicYear) {
        return ResponseEntity.ok(academicService.attendanceDetail(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT), semester, academicYear));
    }

    @GetMapping("/marks")
    public ResponseEntity<List<SubjectMarksDto>> marks(@RequestParam(required = false) Integer semester) {
        return ResponseEntity.ok(academicService.marksForSemester(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT), semester));
    }

    @GetMapping("/announcements")
    public ResponseEntity<List<AnnouncementDto>> announcements(
            @RequestParam(required = false) Integer semester) {
        User s = currentUserService.requireRole(com.campusone.entity.Role.STUDENT);
        Integer sem = semester != null ? semester : profileService.getProfile(s).getCurrentSemester();
        return ResponseEntity.ok(contentService.visibleAnnouncements(s, sem));
    }

    @GetMapping("/materials")
    public ResponseEntity<List<StudyMaterialDto>> materials(@RequestParam(required = false) Integer semester) {
        User s = currentUserService.requireRole(com.campusone.entity.Role.STUDENT);
        Integer sem = semester != null ? semester : profileService.getProfile(s).getCurrentSemester();
        return ResponseEntity.ok(contentService.visibleMaterials(s, sem));
    }

    @GetMapping("/events")
    public ResponseEntity<List<CampusEventDto>> events() {
        return ResponseEntity.ok(contentService.upcomingEvents(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT)));
    }

    @GetMapping("/timetable")
    public ResponseEntity<List<TimetableEntryDto>> timetable(
            @RequestParam(required = false) Integer semester) {
        return ResponseEntity.ok(timetableService.forStudentOrStaff(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT), semester));
    }

    @GetMapping("/timetable/today")
    public ResponseEntity<List<TimetableEntryDto>> timetableToday() {
        return ResponseEntity.ok(timetableService.todayFor(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT)));
    }

    // ---------- Profile ----------

    @GetMapping("/profile")
    public ResponseEntity<StudentProfileDto> profile() {
        return ResponseEntity.ok(profileService.getProfile(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT)));
    }

    @PutMapping("/profile")
    public ResponseEntity<StudentProfileDto> updateProfile(@Valid @RequestBody StudentProfileUpdateRequest req) {
        return ResponseEntity.ok(profileService.updateProfile(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT), req));
    }

    @PostMapping("/profile/resume")
    public ResponseEntity<Map<String, String>> uploadResume(@RequestParam("file") MultipartFile file) {
        User s = currentUserService.requireRole(com.campusone.entity.Role.STUDENT);
        String path = profileService.uploadResume(s, file);
        return ResponseEntity.ok(Map.of("path", path, "fileName", file.getOriginalFilename()));
    }

    @DeleteMapping("/profile/resume")
    public ResponseEntity<Void> deleteResume() {
        profileService.deleteResume(currentUserService.requireRole(com.campusone.entity.Role.STUDENT));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/profile/resume/download")
    public ResponseEntity<org.springframework.core.io.Resource> downloadResume() {
        User s = currentUserService.requireRole(com.campusone.entity.Role.STUDENT);
        String path = profileService.resumePath(s);
        if (path == null) return ResponseEntity.notFound().build();
        return fileDownload(path, profileService.getProfile(s).getResumeFileName());
    }

    @PostMapping("/profile/hackathons")
    public ResponseEntity<HackathonDto> addHackathon(@Valid @RequestBody HackathonRequest req) {
        return ResponseEntity.ok(profileService.addHackathon(
                currentUserService.requireRole(com.campusone.entity.Role.STUDENT), req));
    }

    @DeleteMapping("/profile/hackathons/{id}")
    public ResponseEntity<Void> deleteHackathon(@PathVariable Long id) {
        profileService.deleteHackathon(currentUserService.requireRole(com.campusone.entity.Role.STUDENT), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/profile/hackathons/{id}/certificate")
    public ResponseEntity<Map<String, String>> uploadCertificate(@PathVariable Long id,
                                                                  @RequestParam("file") MultipartFile file) {
        User s = currentUserService.requireRole(com.campusone.entity.Role.STUDENT);
        String path = profileService.uploadHackathonCertificate(s, id, file);
        return ResponseEntity.ok(Map.of("path", path));
    }

    @GetMapping("/profile/domain-options")
    public ResponseEntity<List<String>> domainOptions() {
        return ResponseEntity.ok(profileService.domainOptions());
    }

    // ---------- AI Assistant ----------

    @PostMapping("/assistant")
    public ResponseEntity<AssistantResponse> assistant(@RequestBody AssistantRequest req) {
        User s = currentUserService.requireRole(com.campusone.entity.Role.STUDENT);
        return ResponseEntity.ok(assistantService.ask(s, req.getQuestion()));
    }

    private ResponseEntity<org.springframework.core.io.Resource> fileDownload(String path, String fileName) {
        org.springframework.core.io.Resource res = fileStorageService.load(path);
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + (fileName != null ? fileName : "download") + "\"")
                .body(res);
    }
}
