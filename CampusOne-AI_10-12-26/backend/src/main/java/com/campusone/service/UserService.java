package com.campusone.service;

import com.campusone.dto.CredentialViewResponse;
import com.campusone.dto.UserDto;
import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.UserRepository;
import com.campusone.util.PasswordGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogService activityLogService;
    private final com.campusone.repository.RefreshTokenRepository refreshTokenRepository;
    private final com.campusone.repository.StudentSkillRepository studentSkillRepository;
    private final com.campusone.repository.HackathonRepository hackathonRepository;
    private final com.campusone.repository.StudentProfileRepository studentProfileRepository;
    private final com.campusone.repository.StaffProfileRepository staffProfileRepository;
    private final com.campusone.repository.StaffSubjectAssignmentRepository staffSubjectAssignmentRepository;
    private final com.campusone.repository.StaffClassAssignmentRepository staffClassAssignmentRepository;
    private final com.campusone.repository.AttendanceRepository attendanceRepository;
    private final com.campusone.repository.InternalMarkRepository internalMarkRepository;
    private final com.campusone.repository.SemesterMarkRepository semesterMarkRepository;
    private final com.campusone.repository.ArrearRepository arrearRepository;
    private final com.campusone.repository.TimetableRepository timetableRepository;
    private final com.campusone.repository.AnnouncementRepository announcementRepository;
    private final com.campusone.repository.StudyMaterialRepository studyMaterialRepository;
    private final com.campusone.repository.CampusEventRepository campusEventRepository;
    private final CredentialCryptoService credentialCryptoService;
    private final com.campusone.repository.StaffDepartmentAccessRepository staffDepartmentAccessRepository;
    private final com.campusone.repository.DepartmentRepository departmentRepository;

    @Transactional(readOnly = true)
    public Page<UserDto> search(Role role, String search, Long departmentId,
                                AccountStatus status, Pageable pageable) {
        Specification<User> spec = Specification.where(null);
        if (role != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("role"), role));
        }
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("accountStatus"), status));
        }
        if (departmentId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("department").get("id"), departmentId));
        }
        if (search != null && !search.isBlank()) {
            String like = "%" + search.toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(root.get("email")), like)));
        }
        return userRepository.findAll(spec, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public UserDto getById(Long id) {
        return toDto(userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found")));
    }

    @Transactional
    public UserDto updateUser(Long id, UserDto request, String adminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (request.getName() != null && !request.getName().isBlank()) {
            user.setName(request.getName().trim());
        }
        if (request.getInitial() != null) {
            user.setInitial(request.getInitial());
        }
        if (request.getAdmissionYear() != null) {
            user.setAdmissionYear(request.getAdmissionYear());
        }
        userRepository.save(user);
        activityLogService.log(adminEmail, "USER_UPDATED", "Updated user " + user.getEmail());
        return toDto(user);
    }

    @Transactional
    public UserDto setStatus(Long id, AccountStatus status, String adminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        user.setAccountStatus(status);
        userRepository.save(user);
        activityLogService.log(adminEmail, "USER_STATUS_CHANGED",
                user.getEmail() + " -> " + status);
        return toDto(user);
    }

    /**
     * Reset a user's password to a new secure temporary password.
     * Returns the plaintext temporary password (shown once to admin).
     */
    @Transactional
    public String resetPassword(Long id, String adminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        String temp = PasswordGenerator.generateTemporaryPassword();
        user.setPasswordHash(passwordEncoder.encode(temp));
        user.setMustChangePassword(false);
        // The reset password becomes the new viewable initial credential.
        user.setInitialPasswordEnc(credentialCryptoService.encrypt(temp));
        user.setCredentialStatus(CredentialStatus.AVAILABLE);
        userRepository.save(user);
        activityLogService.log(adminEmail, "PASSWORD_RESET", "Password reset for " + user.getEmail());
        return temp;
    }

    /**
     * Admin-only view of a user's initial/default password.
     * Decrypts the AES-GCM blob only while status == AVAILABLE; the plaintext
     * is never logged and never stored.
     */
    @Transactional
    public CredentialViewResponse viewInitialCredential(Long id, String adminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        CredentialViewResponse res = new CredentialViewResponse();
        res.setUserId(user.getId());
        res.setName(user.getName());
        res.setEmail(user.getEmail());
        res.setRole(user.getRole().name());
        res.setDepartment(user.getDepartment() != null ? user.getDepartment().getName() : null);
        CredentialStatus status = user.getCredentialStatus() != null
                ? user.getCredentialStatus() : CredentialStatus.UNAVAILABLE;
        res.setStatus(status.name());
        if (status == CredentialStatus.AVAILABLE && user.getInitialPasswordEnc() != null) {
            res.setInitialPassword(credentialCryptoService.decrypt(user.getInitialPasswordEnc()));
        }
        // Audit who viewed — never log the password itself.
        activityLogService.log(adminEmail, "PASSWORD_VIEWED",
                "Viewed initial credential status for " + user.getEmail());
        return res;
    }

    /**
     * Permanently delete a student/staff account and all owned academic records.
     * Content authored by the user (announcements, materials, events) is
     * reassigned to the acting admin so no orphaned foreign keys remain.
     */
    @Transactional
    public void deleteUser(Long id, String adminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (user.getRole() == Role.ADMIN) {
            throw ApiException.badRequest("Admin accounts cannot be deleted");
        }
        User admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> ApiException.unauthorized("Admin not found"));
        if (admin.getId().equals(id)) {
            throw ApiException.badRequest("You cannot delete your own account");
        }

        Long uid = user.getId();
        // Auth artifacts
        refreshTokenRepository.deleteByUserId(uid);
        // Owned profile / career data
        studentSkillRepository.deleteByStudentId(uid);
        hackathonRepository.deleteByStudentId(uid);
        studentProfileRepository.deleteById(uid);
        staffProfileRepository.deleteById(uid);
        staffSubjectAssignmentRepository.deleteByStaffId(uid);
        staffClassAssignmentRepository.deleteByStaffId(uid);
        // Academic records owned by the student
        attendanceRepository.deleteByStudentId(uid);
        internalMarkRepository.deleteByStudentId(uid);
        semesterMarkRepository.deleteByStudentId(uid);
        arrearRepository.deleteByStudentId(uid);
        // Records where the user was the actor -> detach or reassign
        attendanceRepository.clearMarkedBy(uid);
        internalMarkRepository.clearUpdatedBy(uid);
        semesterMarkRepository.clearUpdatedBy(uid);
        timetableRepository.clearFacultyReferences(uid);
        // Department access grants (staff member or granting HOD)
        staffDepartmentAccessRepository.deleteByStaffId(uid);
        staffDepartmentAccessRepository.clearGrantedBy(uid);
        // Department HOD assignment
        departmentRepository.clearHod(uid);
        // Authored content is reassigned to the acting admin (FK is non-nullable)
        announcementRepository.reassignPublishedBy(uid, admin);
        studyMaterialRepository.reassignUploadedBy(uid, admin);
        campusEventRepository.reassignCreatedBy(uid, admin);

        userRepository.delete(user);
        activityLogService.log(adminEmail, "USER_DELETED",
                "Deleted " + user.getRole() + " account " + user.getEmail());
    }

    /**
     * Bulk delete. Each id is processed independently so one failure does
     * not roll back the others. Returns per-record results.
     */
    @Transactional
    public List<Map<String, Object>> deleteUsers(List<Long> ids, String adminEmail) {
        List<Map<String, Object>> results = new ArrayList<>();
        if (ids == null) return results;
        for (Long id : ids) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", id);
            try {
                User u = userRepository.findById(id).orElse(null);
                row.put("name", u != null ? u.getName() : null);
                row.put("email", u != null ? u.getEmail() : null);
                deleteUser(id, adminEmail);
                row.put("success", true);
            } catch (Exception e) {
                row.put("success", false);
                row.put("message", e.getMessage() != null ? e.getMessage() : "Delete failed");
            }
            results.add(row);
        }
        return results;
    }

    /**
     * Full profile view for admin: user fields plus role-specific profile
     * data (student profile/skills/hackathons or staff profile).
     */
    @Transactional(readOnly = true)
    public Map<String, Object> userDetails(Long id) {
        User u = userRepository.findByIdWithDepartment(id)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", u.getId());
        out.put("name", u.getName());
        out.put("email", u.getEmail());
        out.put("role", u.getRole().name());
        out.put("initial", u.getInitial());
        out.put("admissionYear", u.getAdmissionYear());
        out.put("accountStatus", u.getAccountStatus().name());
        out.put("mustChangePassword", u.isMustChangePassword());
        out.put("credentialStatus", u.getCredentialStatus() != null ? u.getCredentialStatus().name() : "UNAVAILABLE");
        out.put("createdAt", u.getCreatedAt());
        if (u.getDepartment() != null) {
            out.put("departmentId", u.getDepartment().getId());
            out.put("departmentCode", u.getDepartment().getCode());
            out.put("departmentName", u.getDepartment().getName());
        }

        if (u.getRole() == Role.STUDENT) {
            StudentProfile p = studentProfileRepository.findByUserId(u.getId()).orElse(null);
            if (p != null) {
                Map<String, Object> prof = new LinkedHashMap<>();
                prof.put("phone", p.getPhone());
                prof.put("registerNumber", p.getRegisterNumber());
                prof.put("dateOfBirth", p.getDateOfBirth());
                prof.put("address", p.getAddress());
                prof.put("currentSemester", p.getCurrentSemester());
                prof.put("primaryDomain", p.getPrimaryDomain());
                prof.put("secondaryDomain", p.getSecondaryDomain());
                prof.put("thirdDomain", p.getThirdDomain());
                prof.put("leetcodeUsername", p.getLeetcodeUsername());
                prof.put("leetcodeUrl", p.getLeetcodeUrl());
                prof.put("leetcodeRank", p.getLeetcodeRank());
                prof.put("leetcodeSolved", p.getLeetcodeSolved());
                prof.put("skillrackUsername", p.getSkillrackUsername());
                prof.put("skillrackUrl", p.getSkillrackUrl());
                prof.put("skillrackStats", p.getSkillrackStats());
                prof.put("resumeFileName", p.getResumeFileName());
                prof.put("resumeUploadedAt", p.getResumeUploadedAt());
                prof.put("profileImagePath", p.getProfileImagePath());
                out.put("studentProfile", prof);
            }
            out.put("skills", studentSkillRepository.findByStudentId(u.getId()).stream()
                    .map(com.campusone.entity.StudentSkill::getSkill).toList());
            out.put("hackathons", hackathonRepository.findByStudentIdOrderByYearDesc(u.getId()).stream()
                    .map(h -> {
                        Map<String, Object> m = new LinkedHashMap<String, Object>();
                        m.put("name", h.getName());
                        m.put("year", h.getYear());
                        m.put("achievementType", h.getAchievementType() != null ? h.getAchievementType().name() : null);
                        return m;
                    }).toList());
            out.put("academic", studentAcademic(u.getId()));
            out.put("attendanceSummary", studentAttendanceSummary(u.getId()));
            out.put("profileCompletion", studentCompletion(u, p));
        } else if (u.getRole() == Role.STAFF) {
            StaffProfile p = staffProfileRepository.findByUserId(u.getId()).orElse(null);
            if (p != null) {
                Map<String, Object> prof = new LinkedHashMap<>();
                prof.put("phone", p.getPhone());
                prof.put("designation", p.getDesignation());
                prof.put("staffId", p.getStaffId());
                prof.put("qualification", p.getQualification());
                prof.put("experienceYears", p.getExperienceYears());
                prof.put("profileImagePath", p.getProfileImagePath());
                out.put("staffProfile", prof);
            }
            out.put("teaching", staffTeaching(u.getId()));
            out.put("activity", staffActivity(u.getId()));
        }
        return out;
    }

    // ---------- Student academic performance ----------

    private Map<String, Object> studentAcademic(Long studentId) {
        Map<String, Object> out = new LinkedHashMap<>();
        List<InternalMark> internals = internalMarkRepository.findByStudentId(studentId);
        List<SemesterMark> externals = semesterMarkRepository.findByStudentId(studentId);
        List<Arrear> arrears = arrearRepository.findByStudentId(studentId);

        List<Map<String, Object>> rows = new ArrayList<>();
        for (InternalMark m : internals) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("semester", m.getSemester());
            r.put("subjectCode", m.getSubject() != null ? m.getSubject().getCode() : null);
            r.put("subjectName", m.getSubject() != null ? m.getSubject().getName() : null);
            r.put("type", "INTERNAL");
            r.put("assessment", m.getAssessment());
            r.put("marks", m.getMarks());
            r.put("maxMarks", m.getMaxMarks());
            r.put("percentage", pct(m.getMarks(), m.getMaxMarks()));
            rows.add(r);
        }
        for (SemesterMark m : externals) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("semester", m.getSemester());
            r.put("subjectCode", m.getSubject() != null ? m.getSubject().getCode() : null);
            r.put("subjectName", m.getSubject() != null ? m.getSubject().getName() : null);
            r.put("type", "SEMESTER");
            r.put("assessment", "Semester Exam");
            r.put("marks", m.getMarks());
            r.put("maxMarks", m.getMaxMarks());
            r.put("percentage", pct(m.getMarks(), m.getMaxMarks()));
            rows.add(r);
        }
        rows.sort((a, b) -> {
            int c = Integer.compare((Integer) a.get("semester"), (Integer) b.get("semester"));
            return c != 0 ? c : String.valueOf(a.get("subjectCode")).compareTo(String.valueOf(b.get("subjectCode")));
        });

        // semester-wise averages
        Map<Integer, List<Double>> bySem = new LinkedHashMap<>();
        for (Map<String, Object> r : rows) {
            Object p = r.get("percentage");
            if (p != null) bySem.computeIfAbsent((Integer) r.get("semester"), k -> new ArrayList<>()).add((Double) p);
        }
        List<Map<String, Object>> semSummary = bySem.entrySet().stream()
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("semester", e.getKey());
                    m.put("averagePercentage", Math.round(e.getValue().stream().mapToDouble(Double::doubleValue).average().orElse(0) * 10) / 10.0);
                    m.put("entries", e.getValue().size());
                    return m;
                }).collect(java.util.stream.Collectors.toList());

        // subject-level pass/fail (semester exams only, 40% pass mark)
        long subjectsAttempted = externals.size();
        long passed = externals.stream().filter(m -> {
            Double p = pct(m.getMarks(), m.getMaxMarks());
            return p != null && p >= 40;
        }).count();
        long failed = subjectsAttempted - passed;
        java.util.OptionalDouble avgOpt = rows.stream().map(r -> (Double) r.get("percentage"))
                .filter(Objects::nonNull).mapToDouble(Double::doubleValue).average();
        Double overallAvg = avgOpt.isPresent() ? Math.round(avgOpt.getAsDouble() * 10) / 10.0 : null;
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalEntries", rows.size());
        summary.put("semesterExams", subjectsAttempted);
        summary.put("passedSubjects", passed);
        summary.put("failedSubjects", failed);
        summary.put("averagePercentage", overallAvg != null ? Math.round(overallAvg * 10) / 10.0 : null);
        summary.put("activeArrears", arrears.stream().filter(a -> a.getStatus() == Arrear.Status.ACTIVE).count());
        summary.put("clearedArrears", arrears.stream().filter(a -> a.getStatus() == Arrear.Status.CLEARED).count());
        summary.put("formula", "Pass = percentage >= 40%; Average = mean of all marks percentages");

        List<Map<String, Object>> arrearList = arrears.stream().map(a -> {
            Map<String, Object> m = new LinkedHashMap<String, Object>();
            m.put("subjectCode", a.getSubject() != null ? a.getSubject().getCode() : null);
            m.put("subjectName", a.getSubject() != null ? a.getSubject().getName() : null);
            m.put("semester", a.getSemester());
            m.put("status", a.getStatus().name());
            return m;
        }).collect(java.util.stream.Collectors.toList());

        out.put("entries", rows);
        out.put("semesterSummary", semSummary);
        out.put("summary", summary);
        out.put("arrears", arrearList);
        return out;
    }

    private Double pct(java.math.BigDecimal marks, java.math.BigDecimal max) {
        if (marks == null || max == null || max.signum() == 0) return null;
        return Math.round(marks.doubleValue() / max.doubleValue() * 1000) / 10.0;
    }

    private Map<String, Object> studentAttendanceSummary(Long studentId) {
        Map<String, Object> out = new LinkedHashMap<>();
        List<Attendance> all = attendanceRepository.findByStudentIdOrderBySessionDateDesc(studentId);
        long total = all.size();
        long present = all.stream().filter(a -> a.getStatus() == Attendance.Status.PRESENT).count();
        long absent = all.stream().filter(a -> a.getStatus() == Attendance.Status.ABSENT).count();
        long onDuty = all.stream().filter(a -> a.getStatus() == Attendance.Status.ON_DUTY).count();
        long leave = all.stream().filter(a -> a.getStatus() == Attendance.Status.LEAVE).count();
        long late = all.stream().filter(a -> a.getStatus() == Attendance.Status.LATE).count();
        double pctVal = total == 0 ? -1 : Math.round((present + onDuty + leave + late) * 1000.0 / total) / 10.0;
        out.put("total", total);
        out.put("present", present);
        out.put("absent", absent);
        out.put("onDuty", onDuty);
        out.put("leave", leave);
        out.put("late", late);
        out.put("percentage", pctVal < 0 ? null : pctVal);
        out.put("threshold", 75);
        out.put("belowThreshold", pctVal >= 0 && pctVal < 75);

        // subject-wise
        Map<Long, List<Attendance>> bySubj = all.stream()
                .filter(a -> a.getSubject() != null)
                .collect(java.util.stream.Collectors.groupingBy(a -> a.getSubject().getId()));
        List<Map<String, Object>> subjRows = bySubj.entrySet().stream().map(e -> {
            List<Attendance> l = e.getValue();
            long p = l.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count();
            Map<String, Object> m = new LinkedHashMap<String, Object>();
            m.put("subjectCode", l.get(0).getSubject().getCode());
            m.put("subjectName", l.get(0).getSubject().getName());
            m.put("total", l.size());
            m.put("present", p);
            m.put("percentage", Math.round(p * 1000.0 / l.size()) / 10.0);
            return m;
        }).collect(java.util.stream.Collectors.toList());
        out.put("bySubject", subjRows);

        List<Map<String, Object>> recent = all.stream().limit(20).map(a -> {
            Map<String, Object> m = new LinkedHashMap<String, Object>();
            m.put("date", a.getSessionDate());
            m.put("period", a.getPeriod());
            m.put("subjectCode", a.getSubject() != null ? a.getSubject().getCode() : "Class");
            m.put("status", a.getStatus().name());
            return m;
        }).collect(java.util.stream.Collectors.toList());
        out.put("recent", recent);
        return out;
    }

    private Map<String, Object> studentCompletion(User u, StudentProfile p) {
        // Weighted completion over fields a student can fill in.
        List<String> missing = new ArrayList<>();
        int[] counts = {0, 0}; // [filled, total]
        java.util.function.BiConsumer<String, Boolean> check = (label, ok) -> {
            counts[1]++;
            if (Boolean.TRUE.equals(ok)) counts[0]++; else missing.add(label);
        };
        check.accept("Phone", p != null && p.getPhone() != null && !p.getPhone().isBlank());
        check.accept("Register Number", p != null && p.getRegisterNumber() != null && !p.getRegisterNumber().isBlank());
        check.accept("Date of Birth", p != null && p.getDateOfBirth() != null);
        check.accept("Address", p != null && p.getAddress() != null && !p.getAddress().isBlank());
        check.accept("Current Semester", p != null && p.getCurrentSemester() != null);
        check.accept("Domain", p != null && p.getPrimaryDomain() != null && !p.getPrimaryDomain().isBlank());
        check.accept("Skills", !studentSkillRepository.findByStudentId(u.getId()).isEmpty());
        check.accept("Resume", p != null && p.getResumePath() != null);
        check.accept("LeetCode profile", p != null && p.getLeetcodeUsername() != null && !p.getLeetcodeUsername().isBlank());
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("percentage", Math.round(counts[0] * 100.0 / counts[1]));
        out.put("filled", counts[0]);
        out.put("total", counts[1]);
        out.put("missing", missing);
        return out;
    }

    // ---------- Staff teaching & activity ----------

    private Map<String, Object> staffTeaching(Long staffId) {
        Map<String, Object> out = new LinkedHashMap<>();
        List<StaffSubjectAssignment> assigns = staffSubjectAssignmentRepository.findByStaffId(staffId);
        out.put("subjectAssignments", assigns.stream().map(a -> {
            Map<String, Object> m = new LinkedHashMap<String, Object>();
            m.put("subjectCode", a.getSubject() != null ? a.getSubject().getCode() : null);
            m.put("subjectName", a.getSubject() != null ? a.getSubject().getName() : null);
            m.put("semester", a.getSemester());
            m.put("section", a.getSection());
            return m;
        }).collect(java.util.stream.Collectors.toList()));
        out.put("timetableEntries", timetableRepository.findByFacultyId(staffId).size());
        out.put("substituteEntries", timetableRepository.findAll().stream()
                .filter(t -> t.getSubstituteFaculty() != null && t.getSubstituteFaculty().getId().equals(staffId))
                .count());
        return out;
    }

    private Map<String, Object> staffActivity(Long staffId) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("attendanceMarked", attendanceRepository.findAll().stream()
                .filter(a -> a.getMarkedBy() != null && a.getMarkedBy().getId().equals(staffId)).count());
        out.put("internalMarksUpdated", internalMarkRepository.findAll().stream()
                .filter(m -> m.getUpdatedBy() != null && m.getUpdatedBy().getId().equals(staffId)).count());
        out.put("semesterMarksUpdated", semesterMarkRepository.findAll().stream()
                .filter(m -> m.getUpdatedBy() != null && m.getUpdatedBy().getId().equals(staffId)).count());
        out.put("materialsUploaded", studyMaterialRepository.findByUploadedByIdOrderByCreatedAtDesc(staffId).size());
        out.put("announcementsPublished", announcementRepository.findAllByOrderByPublishedAtDesc().stream()
                .filter(a -> a.getPublishedBy() != null && a.getPublishedBy().getId().equals(staffId)).count());
        out.put("note", "Counts are measurable administrative activity only — not a teaching-quality score.");
        return out;
    }

    /** Resume file path for admin download (student only). */
    @Transactional(readOnly = true)
    public String studentResumePath(Long userId) {
        User u = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
        if (u.getRole() != Role.STUDENT) return null;
        return studentProfileRepository.findByUserId(userId)
                .map(StudentProfile::getResumePath).orElse(null);
    }

    public UserDto toDto(User u) {
        UserDto dto = new UserDto();
        dto.setId(u.getId());
        dto.setName(u.getName());
        dto.setEmail(u.getEmail());
        dto.setRole(u.getRole().name());
        if (u.getDepartment() != null) {
            dto.setDepartmentId(u.getDepartment().getId());
            dto.setDepartmentCode(u.getDepartment().getCode());
            dto.setDepartmentName(u.getDepartment().getName());
        }
        dto.setAdmissionYear(u.getAdmissionYear());
        dto.setInitial(u.getInitial());
        dto.setAccountStatus(u.getAccountStatus().name());
        dto.setMustChangePassword(u.isMustChangePassword());
        dto.setCreatedAt(u.getCreatedAt());
        dto.setUpdatedAt(u.getUpdatedAt());
        return dto;
    }
}
