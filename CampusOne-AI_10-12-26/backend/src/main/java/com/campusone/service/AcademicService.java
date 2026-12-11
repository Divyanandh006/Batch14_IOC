package com.campusone.service;

import com.campusone.dto.*;
import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AcademicService {

    private final AttendanceRepository attendanceRepository;
    private final InternalMarkRepository internalMarkRepository;
    private final SemesterMarkRepository semesterMarkRepository;
    private final ArrearRepository arrearRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StaffScopeService staffScopeService;

    // ---------- STUDENT SIDE ----------

    public double attendancePct(User student) {
        long total = attendanceRepository.countByStatusForStudent(student.getId()).stream()
                .mapToLong(r -> (Long) r[1]).sum();
        if (total == 0) return -1;
        long present = attendanceRepository.countByStatusForStudent(student.getId()).stream()
                .filter(r -> "PRESENT".equals(String.valueOf(r[0])) || "LATE".equals(String.valueOf(r[0])))
                .mapToLong(r -> (Long) r[1]).sum();
        return Math.round(present * 1000.0 / total) / 10.0;
    }

    public double internalAverage(User student) {
        List<InternalMark> marks = internalMarkRepository.findByStudentId(student.getId());
        if (marks.isEmpty()) return -1;
        double sum = marks.stream()
                .mapToDouble(m -> m.getMarks().doubleValue() / m.getMaxMarks().doubleValue() * 100)
                .sum();
        return Math.round(sum / marks.size() * 10) / 10.0;
    }

    public long arrearCount(User student) {
        return arrearRepository.countByStudentIdAndStatus(student.getId(), Arrear.Status.ACTIVE);
    }

    public List<AttendanceSummaryDto> attendanceSummary(User student) {
        List<Attendance> all = attendanceRepository.findByStudentIdOrderBySessionDateDesc(student.getId());
        Map<String, List<Attendance>> grouped = all.stream().collect(Collectors.groupingBy(a ->
                (a.getSemester() != null ? a.getSemester() : 0) + "|" + (a.getAcademicYear() != null ? a.getAcademicYear() : "")));
        List<AttendanceSummaryDto> out = new ArrayList<>();
        for (var e : grouped.entrySet()) {
            List<Attendance> list = e.getValue();
            long present = list.stream().filter(a -> a.getStatus() != Attendance.Status.ABSENT).count();
            long absent = list.size() - present;
            String[] parts = e.getKey().split("\\|");
            out.add(AttendanceSummaryDto.builder()
                    .semester(parts[0].isEmpty() || "0".equals(parts[0]) ? null : Integer.valueOf(parts[0]))
                    .academicYear(parts[1].isEmpty() ? null : parts[1])
                    .totalDays(list.size())
                    .presentDays(present)
                    .absentDays(absent)
                    .percentage(Math.round(present * 1000.0 / list.size()) / 10.0)
                    .build());
        }
        return out;
    }

    public List<AttendanceRecordDto> attendanceDetail(User student, Integer semester, String academicYear) {
        return attendanceRepository.findByStudentIdOrderBySessionDateDesc(student.getId()).stream()
                .filter(a -> semester == null || Objects.equals(a.getSemester(), semester))
                .filter(a -> academicYear == null || Objects.equals(a.getAcademicYear(), academicYear))
                .map(a -> AttendanceRecordDto.builder()
                        .id(a.getId())
                        .date(a.getSessionDate())
                        .day(a.getSessionDate().getDayOfWeek().name())
                        .subjectCode(a.getSubject().getCode())
                        .subjectName(a.getSubject().getName())
                        .period(a.getPeriod())
                        .status(a.getStatus().name())
                        .semester(a.getSemester())
                        .academicYear(a.getAcademicYear())
                        .build())
                .collect(Collectors.toList());
    }

    public List<SubjectMarksDto> marksForSemester(User student, Integer semester) {
        List<Subject> subjects = student.getDepartment() != null
                ? subjectRepository.findByDepartmentId(student.getDepartment().getId())
                : List.of();
        List<Arrear> arrears = arrearRepository.findByStudentId(student.getId());

        return subjects.stream()
                .filter(s -> semester == null || Objects.equals(s.getSemester(), semester))
                .map(s -> buildSubjectMarks(student, s, semester, arrears))
                .collect(Collectors.toList());
    }

    private SubjectMarksDto buildSubjectMarks(User student, Subject s, Integer semester, List<Arrear> arrears) {
        Integer sem = semester != null ? semester : s.getSemester();
        List<InternalMark> internals = internalMarkRepository
                .findByStudentIdAndSemester(student.getId(), sem).stream()
                .filter(m -> m.getSubject().getId().equals(s.getId()))
                .collect(Collectors.toList());

        List<InternalMarkDto> internalDtos = internals.stream()
                .map(m -> InternalMarkDto.builder()
                        .assessment(m.getAssessment()).marks(m.getMarks()).maxMarks(m.getMaxMarks()).build())
                .collect(Collectors.toList());

        BigDecimal iTotal = internals.stream().map(InternalMark::getMarks)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal iMax = internals.stream().map(InternalMark::getMaxMarks)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal iPct = iMax.signum() > 0
                ? iTotal.multiply(BigDecimal.valueOf(100)).divide(iMax, 1, RoundingMode.HALF_UP)
                : null;

        SemesterMark sm = semesterMarkRepository
                .findByStudentIdAndSubjectIdAndSemester(student.getId(), s.getId(), sem).orElse(null);
        SemesterExamDto exam = sm != null && sm.getMarks() != null
                ? SemesterExamDto.builder().marks(sm.getMarks()).maxMarks(sm.getMaxMarks()).build() : null;

        boolean hasArrear = arrears.stream().anyMatch(a ->
                a.getSubject().getId().equals(s.getId())
                && Objects.equals(a.getSemester(), sem)
                && a.getStatus() == Arrear.Status.ACTIVE);

        String status;
        if (hasArrear) status = "ARREAR";
        else if (exam != null && sm.getMaxMarks() != null && sm.getMaxMarks().signum() > 0) {
            status = sm.getMarks().multiply(BigDecimal.valueOf(100))
                    .divide(sm.getMaxMarks(), 0, RoundingMode.HALF_UP)
                    .compareTo(BigDecimal.valueOf(40)) >= 0 ? "PASS" : "FAIL";
        } else status = "INCOMPLETE";

        return SubjectMarksDto.builder()
                .subjectId(s.getId()).subjectCode(s.getCode()).subjectName(s.getName())
                .semester(sem).internals(internalDtos)
                .internalTotal(iTotal).internalMax(iMax).internalPercentage(iPct)
                .semesterExam(exam).hasArrear(hasArrear).status(status)
                .build();
    }

    // ---------- STAFF SIDE ----------

    public Page<StudentRowDto> staffStudentList(User staff, String search, Integer semester, Long subjectId, int page, int size) {
        List<User> scoped = staffScopeService.scopedStudents(staff);
        Set<Long> scopedIds = scoped.stream().map(User::getId).collect(Collectors.toSet());

        List<User> filtered = scoped.stream()
                .filter(u -> search == null || search.isBlank()
                        || u.getName().toLowerCase().contains(search.toLowerCase())
                        || u.getEmail().toLowerCase().contains(search.toLowerCase()))
                .filter(u -> semester == null || studentProfileRepository.findByUserId(u.getId())
                        .map(p -> Objects.equals(p.getCurrentSemester(), semester)).orElse(false))
                .collect(Collectors.toList());

        // subject filter: students having internal marks for that subject
        if (subjectId != null) {
            Set<Long> withSubject = internalMarkRepository
                    .findBySubjectIdAndSemester(subjectId, semester != null ? semester : 0).stream()
                    .map(m -> m.getStudent().getId()).collect(Collectors.toSet());
            filtered = filtered.stream().filter(u -> withSubject.contains(u.getId())).collect(Collectors.toList());
        }

        int from = Math.min(page * size, filtered.size());
        int to = Math.min(from + size, filtered.size());
        List<StudentRowDto> rows = filtered.subList(from, to).stream().map(this::toRow).collect(Collectors.toList());

        return new org.springframework.data.domain.PageImpl<>(rows,
                PageRequest.of(page, size), filtered.size());
    }

    private StudentRowDto toRow(User u) {
        StudentProfile p = studentProfileRepository.findByUserId(u.getId()).orElse(null);
        return StudentRowDto.builder()
                .id(u.getId()).name(u.getName()).email(u.getEmail())
                .departmentName(u.getDepartment() != null ? u.getDepartment().getName() : null)
                .admissionYear(u.getAdmissionYear())
                .semester(p != null ? p.getCurrentSemester() : null)
                .attendancePercentage(attendancePct(u) >= 0 ? attendancePct(u) : null)
                .averageMarks(internalAverage(u) >= 0 ? internalAverage(u) : null)
                .arrearCount(arrearCount(u))
                .primaryDomain(p != null ? p.getPrimaryDomain() : null)
                .resumeAvailable(p != null && p.getResumePath() != null)
                .build();
    }

    // ---------- CLASS ROSTER (staff attendance/marks selection) ----------

    public List<RosterStudentDto> classRoster(User staff, Integer admissionYear, Integer semester) {
        return staffScopeService.classStudents(staff, admissionYear, semester).stream()
                .map(u -> {
                    StudentProfile p = studentProfileRepository.findByUserId(u.getId()).orElse(null);
                    return RosterStudentDto.builder()
                            .studentId(u.getId()).name(u.getName()).email(u.getEmail())
                            .admissionYear(u.getAdmissionYear())
                            .semester(p != null ? p.getCurrentSemester() : null)
                            .build();
                }).collect(Collectors.toList());
    }

    /**
     * Batch class attendance. subjectId may be null for class-level attendance.
     * Upserts on (student, subject, date, period) so re-saving edits records.
     */
    @Transactional
    public void markClassAttendance(User staff, BatchAttendanceRequest req) {
        Subject subject = req.getSubjectId() != null
                ? subjectRepository.findById(req.getSubjectId())
                        .orElseThrow(() -> ApiException.notFound("Subject not found"))
                : null;
        if (subject != null && !staffScopeService.canTeachSubject(staff, subject.getId(), req.getSemester())) {
            throw ApiException.unauthorized("You are not assigned to this subject");
        }
        Set<Long> rosterIds = staffScopeService.classStudents(staff, null, null).stream()
                .map(User::getId).collect(Collectors.toSet());

        for (Map.Entry<Long, String> rec : req.getRecords().entrySet()) {
            Long sid = rec.getKey();
            if (!rosterIds.contains(sid)) {
                throw ApiException.unauthorized("Student " + sid + " is outside your department scope");
            }
            User student = userRepository.findById(sid)
                    .orElseThrow(() -> ApiException.notFound("Student not found"));
            Attendance.Status status;
            try { status = Attendance.Status.valueOf(rec.getValue().toUpperCase()); }
            catch (Exception e) { throw ApiException.badRequest("Invalid status: " + rec.getValue()); }

            List<Attendance> dayRecords = attendanceRepository
                    .findByStudentIdAndSessionDate(sid, req.getDate());
            Attendance att = dayRecords.stream()
                    .filter(a -> a.getPeriod() != null && a.getPeriod().equalsIgnoreCase(req.getPeriod()))
                    .filter(a -> subject == null
                            ? a.getSubject() == null
                            : a.getSubject() != null && a.getSubject().getId().equals(subject.getId()))
                    .findFirst().orElse(null);
            if (att == null) {
                att = Attendance.builder()
                        .student(student).subject(subject).sessionDate(req.getDate())
                        .period(req.getPeriod()).status(status)
                        .semester(req.getSemester()).academicYear(req.getAcademicYear())
                        .markedBy(staff).build();
            } else {
                att.setStatus(status);
                att.setMarkedBy(staff);
            }
            attendanceRepository.save(att);
        }
    }

    /** Attendance history for a class (department + admission year + semester). */
    public List<Map<String, Object>> attendanceHistory(User staff, Integer admissionYear,
                                                       Integer semester, Long subjectId,
                                                       LocalDate from, LocalDate to) {
        List<Long> ids = staffScopeService.classStudents(staff, admissionYear, semester).stream()
                .map(User::getId).toList();
        if (ids.isEmpty()) return List.of();
        return attendanceRepository.findByStudentIdIn(ids).stream()
                .filter(a -> subjectId == null
                        || (a.getSubject() != null && a.getSubject().getId().equals(subjectId)))
                .filter(a -> from == null || !a.getSessionDate().isBefore(from))
                .filter(a -> to == null || !a.getSessionDate().isAfter(to))
                .sorted(Comparator.comparing(Attendance::getSessionDate).reversed())
                .limit(500)
                .map(a -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", a.getId());
                    row.put("studentId", a.getStudent().getId());
                    row.put("studentName", a.getStudent().getName());
                    row.put("date", a.getSessionDate());
                    row.put("period", a.getPeriod());
                    row.put("status", a.getStatus().name());
                    row.put("subjectCode", a.getSubject() != null ? a.getSubject().getCode() : null);
                    row.put("subjectName", a.getSubject() != null ? a.getSubject().getName() : null);
                    row.put("semester", a.getSemester());
                    row.put("academicYear", a.getAcademicYear());
                    row.put("markedBy", a.getMarkedBy() != null ? a.getMarkedBy().getName() : null);
                    return row;
                }).collect(Collectors.toList());
    }

    @Transactional
    public void markAttendance(User staff, MarkAttendanceRequest req) {
        Subject subject = subjectRepository.findById(req.getSubjectId())
                .orElseThrow(() -> ApiException.notFound("Subject not found"));
        if (!staffScopeService.canTeachSubject(staff, subject.getId(), req.getSemester())) {
            throw ApiException.unauthorized("You are not assigned to this subject");
        }
        // ensure students are in staff scope
        for (Long sid : req.getRecords().keySet()) {
            User student = staffScopeService.requireScopedStudent(staff, sid);
            String statusStr = req.getRecords().get(sid);
            Attendance.Status status;
            try { status = Attendance.Status.valueOf(statusStr.toUpperCase()); }
            catch (Exception e) { throw ApiException.badRequest("Invalid status: " + statusStr); }

            List<Attendance> existing = attendanceRepository.findSession(sid, subject.getId(), req.getDate());
            Attendance att = existing.stream()
                    .filter(a -> a.getPeriod().equalsIgnoreCase(req.getPeriod()))
                    .findFirst().orElse(null);
            if (att == null) {
                att = Attendance.builder()
                        .student(student).subject(subject).sessionDate(req.getDate())
                        .period(req.getPeriod()).status(status)
                        .semester(req.getSemester()).academicYear(req.getAcademicYear())
                        .markedBy(staff).build();
            } else {
                att.setStatus(status);
                att.setMarkedBy(staff);
            }
            attendanceRepository.save(att);
        }
    }

    @Transactional
    public void saveMarks(User staff, SaveMarksRequest req) {
        Subject subject = subjectRepository.findById(req.getSubjectId())
                .orElseThrow(() -> ApiException.notFound("Subject not found"));
        if (!staffScopeService.canTeachSubject(staff, subject.getId(), req.getSemester())) {
            throw ApiException.unauthorized("You are not assigned to this subject");
        }
        boolean isInternal = "INTERNAL".equalsIgnoreCase(req.getType());
        if (isInternal && (req.getAssessment() == null || req.getAssessment().isBlank())) {
            throw ApiException.badRequest("Assessment name is required for internal marks");
        }

        for (SaveMarksRequest.Entry e : req.getEntries()) {
            User student = staffScopeService.requireScopedStudent(staff, e.getStudentId());
            if (e.getMarks() != null && e.getMarks().signum() < 0) {
                throw ApiException.badRequest("Marks cannot be negative for student " + e.getStudentId());
            }
            if (e.getMarks() != null && e.getMaxMarks() != null && e.getMaxMarks().signum() > 0
                    && e.getMarks().compareTo(e.getMaxMarks()) > 0) {
                throw ApiException.badRequest("Marks exceed maximum for student " + e.getStudentId());
            }
            if (isInternal) {
                InternalMark m = internalMarkRepository
                        .findByStudentIdAndSubjectIdAndSemesterAndAssessment(
                                student.getId(), subject.getId(), req.getSemester(), req.getAssessment())
                        .orElseGet(() -> InternalMark.builder()
                                .student(student).subject(subject).semester(req.getSemester())
                                .assessment(req.getAssessment()).build());
                m.setMarks(e.getMarks() != null ? e.getMarks() : BigDecimal.ZERO);
                if (e.getMaxMarks() != null) m.setMaxMarks(e.getMaxMarks());
                m.setUpdatedBy(staff);
                internalMarkRepository.save(m);
            } else {
                SemesterMark m = semesterMarkRepository
                        .findByStudentIdAndSubjectIdAndSemester(
                                student.getId(), subject.getId(), req.getSemester())
                        .orElseGet(() -> SemesterMark.builder()
                                .student(student).subject(subject).semester(req.getSemester()).build());
                m.setMarks(e.getMarks());
                m.setMaxMarks(e.getMaxMarks());
                m.setUpdatedBy(staff);
                semesterMarkRepository.save(m);
                // auto-manage arrear: fail => ACTIVE, pass => CLEARED
                boolean pass = e.getMarks() != null && e.getMaxMarks() != null
                        && e.getMaxMarks().signum() > 0
                        && e.getMarks().multiply(BigDecimal.valueOf(100))
                            .divide(e.getMaxMarks(), 0, RoundingMode.HALF_UP)
                            .compareTo(BigDecimal.valueOf(40)) >= 0;
                Arrear ar = arrearRepository.findByStudentId(student.getId()).stream()
                        .filter(a -> a.getSubject().getId().equals(subject.getId())
                                && Objects.equals(a.getSemester(), req.getSemester()))
                        .findFirst().orElse(null);
                if (pass) {
                    if (ar != null && ar.getStatus() == Arrear.Status.ACTIVE) {
                        ar.setStatus(Arrear.Status.CLEARED);
                        ar.setClearedAt(java.time.Instant.now());
                        arrearRepository.save(ar);
                    }
                } else if (ar == null) {
                    arrearRepository.save(Arrear.builder()
                            .student(student).subject(subject).semester(req.getSemester())
                            .status(Arrear.Status.ACTIVE).build());
                }
            }
        }
    }

    // marks grid for staff: all in-scope students for the subject's semester,
    // with existing internal marks pre-filled when present
    public List<Map<String, Object>> marksGrid(User staff, Long subjectId, Integer semester) {
        return marksGrid(staff, subjectId, semester, null);
    }

    public List<Map<String, Object>> marksGrid(User staff, Long subjectId, Integer semester,
                                               Integer admissionYear) {
        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> ApiException.notFound("Subject not found"));
        List<User> scoped = staffScopeService.classStudents(staff, admissionYear, semester);
        List<InternalMark> marks = internalMarkRepository
                .findBySubjectIdAndSemester(subjectId, semester);
        Map<Long, List<InternalMark>> byStudent = marks.stream()
                .collect(Collectors.groupingBy(m -> m.getStudent().getId()));
        return scoped.stream().map(s -> {
            List<InternalMark> list = byStudent.getOrDefault(s.getId(), List.of());
            BigDecimal total = list.stream().map(InternalMark::getMarks)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal max = list.stream().map(InternalMark::getMaxMarks)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("studentId", s.getId());
            row.put("name", s.getName());
            row.put("email", s.getEmail());
            row.put("total", total);
            row.put("max", max);
            row.put("percentage", max.signum() > 0
                    ? total.multiply(BigDecimal.valueOf(100)).divide(max, 1, RoundingMode.HALF_UP) : null);
            row.put("internals", list.stream().map(m -> Map.of(
                    "assessment", m.getAssessment(), "marks", m.getMarks(), "maxMarks", m.getMaxMarks()))
                    .collect(Collectors.toList()));
            return row;
        }).collect(Collectors.toList());
    }
}
