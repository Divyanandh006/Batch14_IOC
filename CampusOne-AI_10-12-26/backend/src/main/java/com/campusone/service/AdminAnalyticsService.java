package com.campusone.service;

import com.campusone.dto.AssistantResponse;
import com.campusone.entity.*;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * College-wide analytics for the admin assistant. All figures are computed
 * from live MySQL data — admin-only endpoint.
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AdminAnalyticsService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final InternalMarkRepository internalMarkRepository;
    private final SemesterMarkRepository semesterMarkRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final CollegeReportService collegeReportService;

    public AssistantResponse ask(String question) {
        String q = question == null ? "" : question.toLowerCase(Locale.ROOT);

        if (q.contains("department") && (q.contains("student") || q.contains("count") || q.contains("many"))) {
            return deptStudentCounts();
        }
        if (q.contains("staff") && (q.contains("department") || q.contains("dept") || q.contains("count") || q.contains("many"))) {
            return deptStaffCounts();
        }
        if (q.contains("batch") || q.contains("admission year") || q.contains("admitted")) {
            return batchCounts();
        }
        if (q.contains("attendance") && (q.contains("department") || q.contains("dept"))) {
            return deptAttendance();
        }
        if (q.contains("low attendance") || q.contains("below") || q.contains("poor attendance")) {
            return lowAttendance();
        }
        if (q.contains("attendance") || q.contains("overall")) {
            return overallAttendance();
        }
        if (q.contains("cgpa") || q.contains("highest") || q.contains("compare") || q.contains("performance report")
                || q.contains("college performance") || q.contains("academic support")
                || q.contains("arrear") || q.contains("semester-wise") || q.contains("semester wise")) {
            return reportQuestion(q);
        }
        if (q.contains("marks") || q.contains("average") || q.contains("performance")) {
            return avgMarksByDept();
        }
        if (q.contains("placed") || q.contains("placement")) {
            return placementStats(q);
        }
        if (q.contains("without resume") || q.contains("no resume") || q.contains("not uploaded")
                || q.contains("missing resume")) {
            return studentsWithoutResume();
        }
        if (q.contains("improvement") || q.contains("fail") || q.contains("weak")
                || q.contains("need help") || q.contains("at risk")) {
            return studentsNeedingImprovement();
        }
        if (q.contains("resume")) {
            return resumeStats();
        }
        if (q.contains("overview") || q.contains("summary") || q.contains("performance")) {
            return collegeOverview();
        }
        return AssistantResponse.builder()
                .answer("I can answer questions like: department-wise student/staff counts, admission batch counts, "
                        + "overall or department-wise attendance, students with low attendance, average marks by department, "
                        + "resume upload stats, or a college performance overview.")
                .intent("HELP")
                .build();
    }

    // ---------- aggregations ----------

    private AssistantResponse deptStudentCounts() {
        List<User> students = activeByRole(Role.STUDENT);
        Map<Long, List<User>> byDept = students.stream()
                .filter(u -> u.getDepartment() != null)
                .collect(Collectors.groupingBy(u -> u.getDepartment().getId()));
        List<Map<String, Object>> rows = departmentRepository.findAll().stream()
                .filter(Department::isActive)
                .map(d -> {
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("department", d.getCode() + " — " + d.getName());
                    m.put("students", byDept.getOrDefault(d.getId(), List.of()).size());
                    return m;
                }).collect(Collectors.toList());
        int total = students.size();
        return AssistantResponse.builder()
                .answer("Total active students: " + total + " across " + rows.size() + " departments.")
                .intent("DEPT_STUDENTS").columns(List.of("department", "students")).table(rows).build();
    }

    private AssistantResponse deptStaffCounts() {
        List<User> staff = activeByRole(Role.STAFF);
        Map<Long, List<User>> byDept = staff.stream()
                .filter(u -> u.getDepartment() != null)
                .collect(Collectors.groupingBy(u -> u.getDepartment().getId()));
        List<Map<String, Object>> rows = departmentRepository.findAll().stream()
                .filter(Department::isActive)
                .map(d -> {
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("department", d.getCode() + " — " + d.getName());
                    m.put("staff", byDept.getOrDefault(d.getId(), List.of()).size());
                    return m;
                }).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Total active staff: " + staff.size() + ".")
                .intent("DEPT_STAFF").columns(List.of("department", "staff")).table(rows).build();
    }

    private AssistantResponse batchCounts() {
        List<User> students = activeByRole(Role.STUDENT);
        Map<Integer, Long> byYear = students.stream()
                .filter(u -> u.getAdmissionYear() != null)
                .collect(Collectors.groupingBy(User::getAdmissionYear, Collectors.counting()));
        List<Map<String, Object>> rows = byYear.entrySet().stream()
                .sorted(Map.Entry.<Integer, Long>comparingByKey().reversed())
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("admissionYear", e.getKey());
                    m.put("students", e.getValue());
                    return m;
                }).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Student count by admission batch:")
                .intent("BATCH_COUNTS").columns(List.of("admissionYear", "students")).table(rows).build();
    }

    private AssistantResponse overallAttendance() {
        List<Attendance> all = attendanceRepository.findAll();
        if (all.isEmpty()) {
            return AssistantResponse.builder().answer("No attendance records found yet.")
                    .intent("ATTENDANCE").build();
        }
        long present = all.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count();
        double pct = Math.round(present * 1000.0 / all.size()) / 10.0;
        return AssistantResponse.builder()
                .answer(String.format("Overall attendance: %.1f%% (%d present of %d records). "
                        + "Present includes On Duty and Leave.", pct, present, all.size()))
                .intent("ATTENDANCE").build();
    }

    private AssistantResponse deptAttendance() {
        Map<Long, List<Attendance>> byDept = attendanceRepository.findAll().stream()
                .filter(a -> a.getStudent() != null && a.getStudent().getDepartment() != null)
                .collect(Collectors.groupingBy(a -> a.getStudent().getDepartment().getId()));
        List<Map<String, Object>> rows = departmentRepository.findAll().stream()
                .filter(Department::isActive)
                .map(d -> {
                    List<Attendance> list = byDept.getOrDefault(d.getId(), List.of());
                    if (list.isEmpty()) return null;
                    long present = list.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count();
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("department", d.getCode());
                    m.put("attendancePct", Math.round(present * 1000.0 / list.size()) / 10.0);
                    m.put("records", list.size());
                    return m;
                }).filter(Objects::nonNull)
                .sorted((a, b) -> Double.compare((Double) b.get("attendancePct"), (Double) a.get("attendancePct")))
                .collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Attendance percentage by department (highest first):")
                .intent("DEPT_ATTENDANCE").columns(List.of("department", "attendancePct", "records")).table(rows).build();
    }

    private AssistantResponse lowAttendance() {
        // per-student attendance % then filter < 75%
        Map<Long, List<Attendance>> byStudent = attendanceRepository.findAll().stream()
                .collect(Collectors.groupingBy(a -> a.getStudent().getId()));
        List<Map<String, Object>> rows = byStudent.entrySet().stream()
                .map(e -> {
                    List<Attendance> list = e.getValue();
                    long present = list.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count();
                    double pct = Math.round(present * 1000.0 / list.size()) / 10.0;
                    if (pct >= 75) return null;
                    User u = list.get(0).getStudent();
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("student", u.getName());
                    m.put("email", u.getEmail());
                    m.put("department", u.getDepartment() != null ? u.getDepartment().getCode() : "—");
                    m.put("attendancePct", pct);
                    return m;
                }).filter(Objects::nonNull)
                .sorted((a, b) -> Double.compare((Double) a.get("attendancePct"), (Double) b.get("attendancePct")))
                .limit(50).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Students below 75% attendance: " + rows.size() + " found.")
                .intent("LOW_ATTENDANCE").columns(List.of("student", "email", "department", "attendancePct")).table(rows).build();
    }

    private AssistantResponse avgMarksByDept() {
        List<InternalMark> internals = internalMarkRepository.findAll();
        List<SemesterMark> sems = semesterMarkRepository.findAll();
        Map<Long, List<Double>> pctByDept = new HashMap<>();
        for (InternalMark m : internals) {
            if (m.getMaxMarks() == null || m.getMaxMarks().signum() == 0 || m.getStudent() == null
                    || m.getStudent().getDepartment() == null) continue;
            double pct = m.getMarks().doubleValue() / m.getMaxMarks().doubleValue() * 100;
            pctByDept.computeIfAbsent(m.getStudent().getDepartment().getId(), k -> new ArrayList<>()).add(pct);
        }
        for (SemesterMark m : sems) {
            if (m.getMarks() == null || m.getMaxMarks() == null || m.getMaxMarks().signum() == 0
                    || m.getStudent() == null || m.getStudent().getDepartment() == null) continue;
            double pct = m.getMarks().doubleValue() / m.getMaxMarks().doubleValue() * 100;
            pctByDept.computeIfAbsent(m.getStudent().getDepartment().getId(), k -> new ArrayList<>()).add(pct);
        }
        List<Map<String, Object>> rows = pctByDept.entrySet().stream()
                .map(e -> {
                    Department d = departmentRepository.findById(e.getKey()).orElse(null);
                    if (d == null) return null;
                    double avg = e.getValue().stream().mapToDouble(Double::doubleValue).average().orElse(0);
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("department", d.getCode());
                    m.put("avgMarksPct", Math.round(avg * 10) / 10.0);
                    m.put("entries", e.getValue().size());
                    return m;
                }).filter(Objects::nonNull)
                .sorted((a, b) -> Double.compare((Double) b.get("avgMarksPct"), (Double) a.get("avgMarksPct")))
                .collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Average marks percentage by department (internal + semester exams):")
                .intent("AVG_MARKS").columns(List.of("department", "avgMarksPct", "entries")).table(rows).build();
    }

    private AssistantResponse resumeStats() {
        long total = studentProfileRepository.findAll().size();
        long withResume = studentProfileRepository.findAll().stream()
                .filter(p -> p.getResumePath() != null).count();
        return AssistantResponse.builder()
                .answer(String.format("%d of %d students have uploaded a resume (%.0f%%).",
                        withResume, total, total == 0 ? 0 : withResume * 100.0 / total))
                .intent("RESUMES").build();
    }

    /**
     * Placement readiness = student has a resume AND a primary domain set.
     * There is no formal "placed" flag in the schema, so the answer states
     * the definition explicitly rather than inventing a placement count.
     */
    private AssistantResponse placementStats(String q) {
        List<User> students = activeByRole(Role.STUDENT);
        Map<Long, StudentProfile> profiles = studentProfileRepository.findAll().stream()
                .filter(p -> p.getUser() != null)
                .collect(Collectors.toMap(p -> p.getUser().getId(), p -> p, (a, b) -> a));
        long ready = students.stream()
                .map(u -> profiles.get(u.getId()))
                .filter(p -> p != null && p.getResumePath() != null && p.getPrimaryDomain() != null)
                .count();
        // department-wise placement readiness
        Map<Long, List<User>> byDept = students.stream()
                .filter(u -> u.getDepartment() != null)
                .collect(Collectors.groupingBy(u -> u.getDepartment().getId()));
        List<Map<String, Object>> rows = departmentRepository.findAll().stream()
                .filter(Department::isActive)
                .map(d -> {
                    List<User> deptStudents = byDept.getOrDefault(d.getId(), List.of());
                    if (deptStudents.isEmpty()) return null;
                    long deptReady = deptStudents.stream()
                            .map(u -> profiles.get(u.getId()))
                            .filter(p -> p != null && p.getResumePath() != null && p.getPrimaryDomain() != null)
                            .count();
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("department", d.getCode());
                    m.put("students", deptStudents.size());
                    m.put("placementReady", deptReady);
                    m.put("ratePct", Math.round(deptReady * 1000.0 / deptStudents.size()) / 10.0);
                    return m;
                }).filter(Objects::nonNull)
                .sorted((a, b) -> Double.compare((Double) b.get("ratePct"), (Double) a.get("ratePct")))
                .collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer(String.format("Placement-ready students (resume + primary domain set): %d of %d (%.0f%%). "
                                + "Department-wise readiness, highest first. Note: 'placed' is approximated by "
                                + "placement-readiness since no formal placement status exists.",
                        ready, students.size(), students.isEmpty() ? 0 : ready * 100.0 / students.size()))
                .intent("PLACEMENT").columns(List.of("department", "students", "placementReady", "ratePct")).table(rows).build();
    }

    private AssistantResponse studentsWithoutResume() {
        List<User> students = activeByRole(Role.STUDENT);
        Map<Long, StudentProfile> profiles = studentProfileRepository.findAll().stream()
                .filter(p -> p.getUser() != null)
                .collect(Collectors.toMap(p -> p.getUser().getId(), p -> p, (a, b) -> a));
        List<Map<String, Object>> rows = students.stream()
                .filter(u -> {
                    StudentProfile p = profiles.get(u.getId());
                    return p == null || p.getResumePath() == null;
                })
                .map(u -> {
                    Map<String, Object> m = new LinkedHashMap<String, Object>();
                    m.put("student", u.getName());
                    m.put("email", u.getEmail());
                    m.put("department", u.getDepartment() != null ? u.getDepartment().getCode() : "—");
                    m.put("admissionYear", u.getAdmissionYear());
                    return m;
                }).limit(50).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Students without an uploaded resume: " + rows.size() + (rows.size() >= 50 ? " (first 50 shown)" : "") + ".")
                .intent("NO_RESUME").columns(List.of("student", "email", "department", "admissionYear")).table(rows).build();
    }

    private AssistantResponse studentsNeedingImprovement() {
        Map<String, Object> r = collegeReportService.report(null, null, null, null);
        Map<String, Object> sp = (Map<String, Object>) r.get("studentPerformance");
        List<Map<String, Object>> rows = (List<Map<String, Object>>) sp.get("studentsNeedingSupport");
        return AssistantResponse.builder()
                .answer("Students needing academic improvement (attendance <75%, avg marks <40%, or active arrears): "
                        + sp.get("supportCount") + " found.")
                .intent("IMPROVEMENT")
                .columns(List.of("name", "email", "avgPct", "attendancePct", "activeArrears"))
                .table(rows.stream().limit(50).collect(Collectors.toList())).build();
    }

    private AssistantResponse collegeOverview() {
        long students = activeByRole(Role.STUDENT).size();
        long staff = activeByRole(Role.STAFF).size();
        long depts = departmentRepository.findAll().stream().filter(Department::isActive).count();
        List<Attendance> att = attendanceRepository.findAll();
        double attPct = att.isEmpty() ? -1
                : Math.round(att.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count()
                        * 1000.0 / att.size()) / 10.0;
        long resumes = studentProfileRepository.findAll().stream().filter(p -> p.getResumePath() != null).count();
        String attStr = attPct < 0 ? "no data" : String.format("%.1f%%", attPct);
        return AssistantResponse.builder()
                .answer(String.format(
                        "College overview: %d active students, %d staff, %d active departments. "
                                + "Overall attendance: %s. Resumes uploaded: %d. "
                                + "Ask me for department-wise breakdowns, low-attendance students, or average marks.",
                        students, staff, depts, attStr, resumes))
                .intent("OVERVIEW").build();
    }

    /** Answer performance questions from the College Performance Report aggregation. */
    private AssistantResponse reportQuestion(String q) {
        Map<String, Object> r = collegeReportService.report(null, null, null, null);
        Map<String, Object> sp = (Map<String, Object>) r.get("studentPerformance");
        Map<String, Object> summary = (Map<String, Object>) r.get("summary");
        List<Map<String, Object>> depts = (List<Map<String, Object>>) r.get("departments");

        if (q.contains("cgpa") || q.contains("highest") || q.contains("compare") || q.contains("department")) {
            List<Map<String, Object>> rows = depts.stream()
                    .sorted((a, b) -> Double.compare(
                            b.get("avgScorePct") != null ? (Double) b.get("avgScorePct") : -1,
                            a.get("avgScorePct") != null ? (Double) a.get("avgScorePct") : -1))
                    .map(d -> {
                        Map<String, Object> row = new LinkedHashMap<>();
                        row.put("department", d.get("code"));
                        row.put("avgScorePct", d.get("avgScorePct"));
                        row.put("passPct", d.get("passPct"));
                        row.put("avgAttendancePct", d.get("avgAttendancePct"));
                        row.put("activeArrears", d.get("activeArrears"));
                        return row;
                    }).collect(Collectors.toList());
            return AssistantResponse.builder()
                    .answer("Department-wise performance (average marks %, pass %, attendance %, arrears):")
                    .intent("DEPT_PERFORMANCE")
                    .columns(List.of("department", "avgScorePct", "passPct", "avgAttendancePct", "activeArrears"))
                    .table(rows).build();
        }
        if (q.contains("arrear")) {
            List<Map<String, Object>> rows = (List<Map<String, Object>>) sp.get("studentsNeedingSupport");
            return AssistantResponse.builder()
                    .answer("Students with active arrears or academic risk: " + sp.get("supportCount")
                            + " (includes attendance <75%, avg <40%, or active arrears).")
                    .intent("ACADEMIC_SUPPORT")
                    .columns(List.of("name", "email", "avgPct", "attendancePct", "activeArrears"))
                    .table(rows.stream().limit(50).collect(Collectors.toList())).build();
        }
        if (q.contains("semester")) {
            List<Map<String, Object>> rows = (List<Map<String, Object>>) sp.get("semesterTrend");
            return AssistantResponse.builder()
                    .answer("Semester-wise average marks %: ")
                    .intent("SEMESTER_TREND").columns(List.of("semester", "avgPct", "entries")).table(rows).build();
        }
        // performance report / overview
        return AssistantResponse.builder()
                .answer(String.format(
                        "College performance: %d students, %d staff, %d departments. "
                                + "Average score: %s%%, pass rate: %s%%. "
                                + "%d students need academic support, %d below 75%% attendance, %d active arrears. "
                                + "Resumes: %d/%d.",
                        summary.get("totalStudents"), summary.get("totalStaff"), summary.get("totalDepartments"),
                        sp.get("averageScorePct") != null ? sp.get("averageScorePct") : "n/a",
                        sp.get("passPct") != null ? sp.get("passPct") : "n/a",
                        sp.get("supportCount"), sp.get("attendanceBelow75"), sp.get("activeArrears"),
                        summary.get("resumesUploaded"), summary.get("totalStudents")))
                .intent("PERFORMANCE_REPORT").build();
    }

    private List<User> activeByRole(Role role) {
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == role && u.getAccountStatus() == AccountStatus.ACTIVE)
                .collect(Collectors.toList());
    }
}
