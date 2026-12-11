package com.campusone.config;

import com.campusone.entity.*;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Optional demo-data seeder. Enabled with -Dspring-boot.run.arguments=--app.demo.seed=true
 * (or APP_DEMO_SEED=true env). Idempotent: students that already have marks or
 * attendance records are skipped, and placement domains are only filled when null.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.demo", name = "seed", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final SubjectRepository subjectRepository;
    private final InternalMarkRepository internalMarkRepository;
    private final SemesterMarkRepository semesterMarkRepository;
    private final AttendanceRepository attendanceRepository;

    private static final String[] DOMAINS = {
            "Software Development", "Data Analytics", "Artificial Intelligence / Machine Learning",
            "Cloud Computing", "DevOps", "Cybersecurity", "Embedded Systems"};
    private static final String[] SECONDARY = {
            "Web Development", "Java Development", "Python Development",
            "Data Engineering", "MLOps", "Full Stack Development"};

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<User> students = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.STUDENT && u.getAccountStatus() == AccountStatus.ACTIVE)
                .collect(Collectors.toList());
        Map<Long, StudentProfile> profiles = studentProfileRepository.findAll().stream()
                .filter(p -> p.getUser() != null)
                .collect(Collectors.toMap(p -> p.getUser().getId(), p -> p, (a, b) -> a));
        Map<Long, List<Subject>> subjectsByDept = subjectRepository.findAll().stream()
                .filter(Subject::isActive)
                .filter(s -> s.getDepartment() != null)
                .collect(Collectors.groupingBy(s -> s.getDepartment().getId()));
        // staff per dept to attribute mark entry / attendance marking
        Map<Long, User> staffByDept = userRepository.findAll().stream()
                .filter(u -> (u.getRole() == Role.STAFF || u.getRole() == Role.HOD)
                        && u.getDepartment() != null)
                .collect(Collectors.toMap(u -> u.getDepartment().getId(), u -> u, (a, b) -> a));

        Set<Long> studentsWithMarks = internalMarkRepository.findAll().stream()
                .map(m -> m.getStudent().getId()).collect(Collectors.toSet());
        studentsWithMarks.addAll(semesterMarkRepository.findAll().stream()
                .map(m -> m.getStudent().getId()).collect(Collectors.toSet()));
        Set<Long> studentsWithAttendance = attendanceRepository.findAll().stream()
                .map(a -> a.getStudent().getId()).collect(Collectors.toSet());

        int marksSeeded = 0, attSeeded = 0, domainsSeeded = 0;
        Random rnd = new Random(42);

        for (User s : students) {
            StudentProfile prof = profiles.get(s.getId());
            Integer sem = prof != null && prof.getCurrentSemester() != null
                    ? prof.getCurrentSemester()
                    : s.getAdmissionYear() != null
                        ? Math.max(1, Math.min(8, (java.time.Year.now().getValue() - s.getAdmissionYear()) * 2 - 1))
                        : 1;
            Long deptId = s.getDepartment() != null ? s.getDepartment().getId() : null;
            List<Subject> deptSubjects = deptId != null
                    ? subjectsByDept.getOrDefault(deptId, List.of()).stream()
                        .filter(sub -> sem == null || sub.getSemester() == null || sub.getSemester().equals(sem)
                                || subjectsByDept.get(deptId).indexOf(sub) < 6)
                        .limit(6).collect(Collectors.toList())
                    : List.of();
            User staff = deptId != null ? staffByDept.get(deptId) : null;

            // ---- marks (only if student has none) ----
            if (!studentsWithMarks.contains(s.getId()) && !deptSubjects.isEmpty()) {
                for (Subject sub : deptSubjects) {
                    for (String ia : new String[]{"Internal 1", "Internal 2"}) {
                        internalMarkRepository.save(InternalMark.builder()
                                .student(s).subject(sub).semester(sem).assessment(ia)
                                .marks(BigDecimal.valueOf(15 + rnd.nextInt(34)))
                                .maxMarks(new BigDecimal("50"))
                                .updatedBy(staff).build());
                    }
                    semesterMarkRepository.save(SemesterMark.builder()
                            .student(s).subject(sub).semester(sem)
                            .marks(BigDecimal.valueOf(35 + rnd.nextInt(56)))
                            .maxMarks(new BigDecimal("100"))
                            .updatedBy(staff).build());
                    marksSeeded++;
                }
            }

            // ---- attendance (only if student has none) ----
            if (!studentsWithAttendance.contains(s.getId()) && !deptSubjects.isEmpty()) {
                Subject sub = deptSubjects.get(0);
                LocalDate start = LocalDate.now().minusMonths(4);
                String ay = start.getYear() + "-" + (start.getYear() + 1);
                int idx = 0;
                for (int d = 0; d < 60 && idx < 40; d++) {
                    LocalDate date = start.plusDays(d);
                    if (date.getDayOfWeek().getValue() > 5 || date.isAfter(LocalDate.now().minusDays(1))) continue;
                    Attendance.Status st = rnd.nextInt(100) < 8 ? Attendance.Status.ABSENT
                            : rnd.nextInt(100) < 5 ? Attendance.Status.LATE : Attendance.Status.PRESENT;
                    attendanceRepository.save(Attendance.builder()
                            .student(s).subject(sub).sessionDate(date)
                            .semester(sem).academicYear(ay)
                            .period("P" + (1 + (idx % 6)))
                            .status(st).markedBy(staff).build());
                    idx++;
                }
                attSeeded++;
            }

            // ---- placement profile + domains (create profile if missing) ----
            if (prof == null) {
                prof = StudentProfile.builder()
                        .user(s)
                        .currentSemester(sem)
                        .build();
            }
            if (prof.getPrimaryDomain() == null) {
                int i = Math.floorMod(s.getId().intValue(), DOMAINS.length);
                prof.setPrimaryDomain(DOMAINS[i]);
                prof.setSecondaryDomain(SECONDARY[Math.floorMod(i + 1, SECONDARY.length)]);
                prof.setThirdDomain(SECONDARY[Math.floorMod(i + 3, SECONDARY.length)]);
                studentProfileRepository.save(prof);
                domainsSeeded++;
            }
        }
        log.info("Demo seed complete: {} students got marks, {} got attendance, {} got domains",
                marksSeeded, attSeeded, domainsSeeded);
    }
}
