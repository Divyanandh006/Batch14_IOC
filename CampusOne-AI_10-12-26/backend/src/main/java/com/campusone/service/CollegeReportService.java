package com.campusone.service;

import com.campusone.entity.*;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * College Performance Report — all figures computed live from MySQL.
 * Filters: departmentId, admissionYear, academicYear, semester.
 * Formulas:
 *  - Pass % = students with semester-exam percentage >= 40 / students with >=1 semester exam
 *  - Avg score % = mean of all marks percentages (internal + semester)
 *  - Attendance % = non-ABSENT records / total records
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CollegeReportService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final InternalMarkRepository internalMarkRepository;
    private final SemesterMarkRepository semesterMarkRepository;
    private final AttendanceRepository attendanceRepository;
    private final ArrearRepository arrearRepository;
    private final StaffSubjectAssignmentRepository staffSubjectAssignmentRepository;
    private final StudyMaterialRepository studyMaterialRepository;
    private final AnnouncementRepository announcementRepository;
    private final TimetableRepository timetableRepository;

    public Map<String, Object> report(Long departmentId, Integer admissionYear,
                                      String academicYear, Integer semester) {
        List<User> students = filterStudents(departmentId, admissionYear);
        List<User> staff = filterStaff(departmentId);
        Set<Long> studentIds = students.stream().map(User::getId).collect(Collectors.toSet());
        List<Department> depts = departmentRepository.findAll().stream()
                .filter(Department::isActive).collect(Collectors.toList());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("generatedAt", java.time.Instant.now());
        Map<String, Object> filters = new LinkedHashMap<>();
        filters.put("departmentId", departmentId);
        filters.put("admissionYear", admissionYear);
        filters.put("academicYear", academicYear);
        filters.put("semester", semester);
        out.put("filters", filters);
        out.put("summary", summary(students, staff, depts));
        out.put("departments", deptTable(depts, students, staff));
        out.put("studentPerformance", studentPerformance(students, studentIds, semester));
        out.put("staffPerformance", staffPerformance(staff, depts));
        out.put("trends", trends(students, studentIds, semester));
        out.put("readiness", readiness(students, studentIds));
        return out;
    }

    // ---------- filters ----------

    private List<User> filterStudents(Long deptId, Integer year) {
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.STUDENT && u.getAccountStatus() == AccountStatus.ACTIVE)
                .filter(u -> deptId == null || (u.getDepartment() != null && u.getDepartment().getId().equals(deptId)))
                .filter(u -> year == null || Objects.equals(u.getAdmissionYear(), year))
                .collect(Collectors.toList());
    }

    private List<User> filterStaff(Long deptId) {
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.STAFF && u.getAccountStatus() == AccountStatus.ACTIVE)
                .filter(u -> deptId == null || (u.getDepartment() != null && u.getDepartment().getId().equals(deptId)))
                .collect(Collectors.toList());
    }

    // ---------- A. summary ----------

    private Map<String, Object> summary(List<User> students, List<User> staff, List<Department> depts) {
        long profiles = studentProfileRepository.findAll().stream()
                .filter(p -> students.stream().anyMatch(s -> s.getId().equals(p.getUserId()))).count();
        long resumes = studentProfileRepository.findAll().stream()
                .filter(p -> p.getResumePath() != null
                        && students.stream().anyMatch(s -> s.getId().equals(p.getUserId()))).count();
        long withMarks = students.stream()
                .filter(s -> !internalMarkRepository.findByStudentId(s.getId()).isEmpty()
                        || !semesterMarkRepository.findByStudentId(s.getId()).isEmpty()).count();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalStudents", students.size());
        m.put("totalStaff", staff.size());
        m.put("totalDepartments", depts.size());
        m.put("totalAccounts", userRepository.count());
        m.put("studentProfilesCompleted", profiles);
        m.put("resumesUploaded", resumes);
        m.put("studentsWithAcademicRecords", withMarks);
        return m;
    }

    // ---------- B. department table ----------

    private List<Map<String, Object>> deptTable(List<Department> depts, List<User> students, List<User> staff) {
        Map<Long, List<User>> stuByDept = students.stream()
                .filter(u -> u.getDepartment() != null)
                .collect(Collectors.groupingBy(u -> u.getDepartment().getId()));
        Map<Long, List<User>> staByDept = staff.stream()
                .filter(u -> u.getDepartment() != null)
                .collect(Collectors.groupingBy(u -> u.getDepartment().getId()));
        return depts.stream().map(d -> {
            List<User> ds = stuByDept.getOrDefault(d.getId(), List.of());
            List<User> ts = staByDept.getOrDefault(d.getId(), List.of());
            Set<Long> ids = ds.stream().map(User::getId).collect(Collectors.toSet());
            Map<String, Object> m = new LinkedHashMap<String, Object>();
            m.put("code", d.getCode());
            m.put("name", d.getName());
            m.put("students", ds.size());
            m.put("staff", ts.size());
            m.put("avgScorePct", avgScorePct(ids));
            m.put("passPct", passPct(ids));
            m.put("avgAttendancePct", avgAttendancePct(ids));
            m.put("activeArrears", activeArrears(ids));
            m.put("resumePct", resumePct(ids));
            return m;
        }).collect(Collectors.toList());
    }

    // ---------- C. student performance ----------

    private Map<String, Object> studentPerformance(List<User> students, Set<Long> ids, Integer semester) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("averageScorePct", avgScorePct(ids));
        m.put("passPct", passPct(ids));

        // semester-wise trend
        Map<Integer, List<Double>> bySem = new TreeMap<>();
        for (SemesterMark sm : semesterMarkRepository.findAll()) {
            if (!ids.contains(sm.getStudent().getId()) || sm.getMarks() == null || sm.getMaxMarks() == null
                    || sm.getMaxMarks().signum() == 0) continue;
            if (semester != null && !Objects.equals(sm.getSemester(), semester)) continue;
            bySem.computeIfAbsent(sm.getSemester(), k -> new ArrayList<>())
                    .add(sm.getMarks().doubleValue() / sm.getMaxMarks().doubleValue() * 100);
        }
        m.put("semesterTrend", bySem.entrySet().stream().map(e -> {
            Map<String, Object> r = new LinkedHashMap<String, Object>();
            r.put("semester", e.getKey());
            r.put("avgPct", Math.round(e.getValue().stream().mapToDouble(Double::doubleValue).average().orElse(0) * 10) / 10.0);
            r.put("entries", e.getValue().size());
            return r;
        }).collect(Collectors.toList()));

        // per-student average for ranking/support
        Map<Long, Double> stuAvg = new HashMap<>();
        Map<Long, List<Double>> pcts = new HashMap<>();
        for (InternalMark im : internalMarkRepository.findAll()) {
            if (!ids.contains(im.getStudent().getId()) || im.getMaxMarks() == null || im.getMaxMarks().signum() == 0) continue;
            pcts.computeIfAbsent(im.getStudent().getId(), k -> new ArrayList<>())
                    .add(im.getMarks().doubleValue() / im.getMaxMarks().doubleValue() * 100);
        }
        for (SemesterMark sm : semesterMarkRepository.findAll()) {
            if (!ids.contains(sm.getStudent().getId()) || sm.getMaxMarks() == null || sm.getMaxMarks().signum() == 0) continue;
            pcts.computeIfAbsent(sm.getStudent().getId(), k -> new ArrayList<>())
                    .add(sm.getMarks().doubleValue() / sm.getMaxMarks().doubleValue() * 100);
        }
        pcts.forEach((k, v) -> stuAvg.put(k, v.stream().mapToDouble(Double::doubleValue).average().orElse(0)));

        // attendance per student
        Map<Long, List<Attendance>> attByStu = attendanceRepository.findAll().stream()
                .filter(a -> ids.contains(a.getStudent().getId()))
                .collect(Collectors.groupingBy(a -> a.getStudent().getId()));
        Map<Long, Double> attPct = new HashMap<>();
        attByStu.forEach((k, v) -> {
            long present = v.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count();
            attPct.put(k, Math.round(present * 1000.0 / v.size()) / 10.0);
        });

        List<User> stuList = students;
        // high performers: top 5 by avg pct (min 3 entries)
        m.put("highPerformers", stuAvg.entrySet().stream()
                .filter(e -> pcts.get(e.getKey()).size() >= 3)
                .sorted(Map.Entry.<Long, Double>comparingByValue().reversed())
                .limit(5).map(e -> {
                    User u = stuList.stream().filter(s -> s.getId().equals(e.getKey())).findFirst().orElse(null);
                    Map<String, Object> r = new LinkedHashMap<String, Object>();
                    r.put("name", u != null ? u.getName() : null);
                    r.put("email", u != null ? u.getEmail() : null);
                    r.put("avgPct", Math.round(e.getValue() * 10) / 10.0);
                    return r;
                }).collect(Collectors.toList()));

        // students needing support: attendance <75% OR active arrears OR avg <40
        Set<Long> arrearStu = arrearRepository.findAll().stream()
                .filter(a -> a.getStatus() == Arrear.Status.ACTIVE && ids.contains(a.getStudent().getId()))
                .map(a -> a.getStudent().getId()).collect(Collectors.toSet());
        List<Map<String, Object>> support = stuList.stream()
                .filter(u -> {
                    Double ap = stuAvg.get(u.getId());
                    Double at = attPct.get(u.getId());
                    boolean lowAtt = at != null && at < 75;
                    boolean lowMarks = ap != null && ap < 40;
                    return lowAtt || lowMarks || arrearStu.contains(u.getId());
                })
                .map(u -> {
                    Map<String, Object> r = new LinkedHashMap<String, Object>();
                    r.put("name", u.getName());
                    r.put("email", u.getEmail());
                    r.put("avgPct", stuAvg.containsKey(u.getId()) ? Math.round(stuAvg.get(u.getId()) * 10) / 10.0 : null);
                    r.put("attendancePct", attPct.get(u.getId()));
                    r.put("activeArrears", arrearStu.contains(u.getId()));
                    return r;
                }).collect(Collectors.toList());
        m.put("studentsNeedingSupport", support);
        m.put("supportCount", support.size());
        m.put("attendanceBelow75", attPct.values().stream().filter(v -> v < 75).count());
        m.put("activeArrears", arrearStu.size());
        m.put("formula", "Support = attendance<75% OR avg marks<40% OR active arrears; High performer = top-5 avg with >=3 entries");
        return m;
    }

    // ---------- D. staff performance ----------

    private Map<String, Object> staffPerformance(List<User> staff, List<Department> depts) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalStaff", staff.size());
        Set<Long> staffIds = staff.stream().map(User::getId).collect(Collectors.toSet());

        Map<Long, List<User>> byDept = staff.stream()
                .filter(u -> u.getDepartment() != null)
                .collect(Collectors.groupingBy(u -> u.getDepartment().getId()));
        m.put("departmentCounts", depts.stream().map(d -> {
            Map<String, Object> r = new LinkedHashMap<String, Object>();
            r.put("code", d.getCode());
            r.put("staff", byDept.getOrDefault(d.getId(), List.of()).size());
            return r;
        }).collect(Collectors.toList()));

        m.put("subjectAssignments", staffSubjectAssignmentRepository.findAll().stream()
                .filter(a -> staffIds.contains(a.getStaff().getId())).count());
        m.put("timetableEntries", timetableRepository.findAll().stream()
                .filter(t -> t.getFaculty() != null && staffIds.contains(t.getFaculty().getId())).count());
        m.put("substituteAssignments", timetableRepository.findAll().stream()
                .filter(t -> t.getSubstituteFaculty() != null && staffIds.contains(t.getSubstituteFaculty().getId())).count());
        m.put("attendanceMarked", attendanceRepository.findAll().stream()
                .filter(a -> a.getMarkedBy() != null && staffIds.contains(a.getMarkedBy().getId())).count());
        m.put("internalMarksUpdated", internalMarkRepository.findAll().stream()
                .filter(x -> x.getUpdatedBy() != null && staffIds.contains(x.getUpdatedBy().getId())).count());
        m.put("semesterMarksUpdated", semesterMarkRepository.findAll().stream()
                .filter(x -> x.getUpdatedBy() != null && staffIds.contains(x.getUpdatedBy().getId())).count());
        m.put("materialsUploaded", studyMaterialRepository.findAll().stream()
                .filter(x -> x.getUploadedBy() != null && staffIds.contains(x.getUploadedBy().getId())).count());
        m.put("announcementsPublished", announcementRepository.findAll().stream()
                .filter(x -> x.getPublishedBy() != null && staffIds.contains(x.getPublishedBy().getId())).count());
        m.put("note", "Activity counts are measurable administrative workload only — not a teaching-quality score.");
        return m;
    }

    // ---------- E. trends ----------

    private Map<String, Object> trends(List<User> students, Set<Long> ids, Integer semester) {
        Map<String, Object> m = new LinkedHashMap<>();

        // arrears by semester
        Map<Integer, Long> arrBySem = arrearRepository.findAll().stream()
                .filter(a -> a.getStatus() == Arrear.Status.ACTIVE && ids.contains(a.getStudent().getId()))
                .collect(Collectors.groupingBy(Arrear::getSemester, Collectors.counting()));
        m.put("arrearsBySemester", arrBySem.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> Map.of("semester", e.getKey(), "count", e.getValue()))
                .collect(Collectors.toList()));

        // attendance by status
        Map<String, Long> attStatus = attendanceRepository.findAll().stream()
                .filter(a -> ids.contains(a.getStudent().getId()))
                .collect(Collectors.groupingBy(a -> a.getStatus().name(), Collectors.counting()));
        m.put("attendanceByStatus", attStatus);

        // admission batch comparison (avg score %)
        Map<Integer, List<Double>> batchPcts = new TreeMap<>();
        Map<Long, Integer> yearById = students.stream()
                .filter(u -> u.getAdmissionYear() != null)
                .collect(Collectors.toMap(User::getId, User::getAdmissionYear));
        for (SemesterMark sm : semesterMarkRepository.findAll()) {
            Integer y = yearById.get(sm.getStudent().getId());
            if (y == null || sm.getMaxMarks() == null || sm.getMaxMarks().signum() == 0) continue;
            batchPcts.computeIfAbsent(y, k -> new ArrayList<>())
                    .add(sm.getMarks().doubleValue() / sm.getMaxMarks().doubleValue() * 100);
        }
        m.put("batchComparison", batchPcts.entrySet().stream().map(e -> {
            Map<String, Object> r = new LinkedHashMap<String, Object>();
            r.put("admissionYear", e.getKey());
            r.put("avgPct", Math.round(e.getValue().stream().mapToDouble(Double::doubleValue).average().orElse(0) * 10) / 10.0);
            r.put("students", students.stream().filter(s -> Objects.equals(s.getAdmissionYear(), e.getKey())).count());
            return r;
        }).collect(Collectors.toList()));
        return m;
    }

    // ---------- F. readiness ----------

    private Map<String, Object> readiness(List<User> students, Set<Long> ids) {
        Map<String, Object> m = new LinkedHashMap<>();
        int n = Math.max(ids.size(), 1);
        long resumes = studentProfileRepository.findAll().stream()
                .filter(p -> p.getResumePath() != null && ids.contains(p.getUserId())).count();
        long skills = ids.stream().filter(id -> !studentSkillRepository.findByStudentId(id).isEmpty()).count();
        long coding = studentProfileRepository.findAll().stream()
                .filter(p -> p.getLeetcodeUsername() != null && !p.getLeetcodeUsername().isBlank()
                        && ids.contains(p.getUserId())).count();
        m.put("totalStudents", ids.size());
        m.put("resumesUploaded", resumes);
        m.put("resumePct", Math.round(resumes * 100.0 / n));
        m.put("skillProfiles", skills);
        m.put("skillProfilePct", Math.round(skills * 100.0 / n));
        m.put("codingProfiles", coding);
        m.put("codingProfilePct", Math.round(coding * 100.0 / n));
        m.put("certifications", "No certification records in the system yet");
        m.put("placedStudents", "No placement records in the system yet");
        m.put("note", "Placement eligibility is not assumed from resume uploads.");
        return m;
    }

    // ---------- shared aggregations ----------

    private Double avgScorePct(Set<Long> ids) {
        List<Double> pcts = new ArrayList<>();
        for (InternalMark im : internalMarkRepository.findAll()) {
            if (ids.contains(im.getStudent().getId()) && im.getMaxMarks() != null && im.getMaxMarks().signum() > 0
                    && im.getMarks() != null)
                pcts.add(im.getMarks().doubleValue() / im.getMaxMarks().doubleValue() * 100);
        }
        for (SemesterMark sm : semesterMarkRepository.findAll()) {
            if (ids.contains(sm.getStudent().getId()) && sm.getMaxMarks() != null && sm.getMaxMarks().signum() > 0
                    && sm.getMarks() != null)
                pcts.add(sm.getMarks().doubleValue() / sm.getMaxMarks().doubleValue() * 100);
        }
        return pcts.isEmpty() ? null : Math.round(pcts.stream().mapToDouble(Double::doubleValue).average().orElse(0) * 10) / 10.0;
    }

    private Double passPct(Set<Long> ids) {
        // students with >=1 semester exam; pass = avg semester-exam pct >= 40
        Map<Long, List<Double>> byStu = new HashMap<>();
        for (SemesterMark sm : semesterMarkRepository.findAll()) {
            if (!ids.contains(sm.getStudent().getId()) || sm.getMaxMarks() == null || sm.getMaxMarks().signum() == 0
                    || sm.getMarks() == null) continue;
            byStu.computeIfAbsent(sm.getStudent().getId(), k -> new ArrayList<>())
                    .add(sm.getMarks().doubleValue() / sm.getMaxMarks().doubleValue() * 100);
        }
        if (byStu.isEmpty()) return null;
        long passed = byStu.values().stream()
                .filter(v -> v.stream().mapToDouble(Double::doubleValue).average().orElse(0) >= 40).count();
        return Math.round(passed * 1000.0 / byStu.size()) / 10.0;
    }

    private Double avgAttendancePct(Set<Long> ids) {
        List<Attendance> att = attendanceRepository.findAll().stream()
                .filter(a -> ids.contains(a.getStudent().getId())).collect(Collectors.toList());
        if (att.isEmpty()) return null;
        long present = att.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count();
        return Math.round(present * 1000.0 / att.size()) / 10.0;
    }

    private long activeArrears(Set<Long> ids) {
        return arrearRepository.findAll().stream()
                .filter(a -> a.getStatus() == Arrear.Status.ACTIVE && ids.contains(a.getStudent().getId())).count();
    }

    private Double resumePct(Set<Long> ids) {
        if (ids.isEmpty()) return null;
        long resumes = studentProfileRepository.findAll().stream()
                .filter(p -> p.getResumePath() != null && ids.contains(p.getUserId())).count();
        return Math.round(resumes * 1000.0 / ids.size()) / 10.0;
    }
}
