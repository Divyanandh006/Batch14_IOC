package com.campusone.service;

import com.campusone.dto.*;
import com.campusone.entity.*;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Student AI assistant: classifies intent, runs permission-scoped queries
 * against real DB records, and formats the answer. Never invents data.
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class StudentAssistantService {

    private final AcademicService academicService;
    private final ContentService contentService;
    private final TimetableService timetableService;
    private final StudentProfileService studentProfileService;

    public AssistantResponse ask(User student, String question) {
        String q = question.toLowerCase(Locale.ROOT);

        if (q.matches(".*(attendance|present).*")) {
            return attendanceAnswer(student);
        }
        if (q.matches(".*(mark|score|grade|result|internal|semester\\s*exam).*")) {
            return marksAnswer(student, q);
        }
        if (q.matches(".*(arrear|backlog|fail|failed).*")) {
            return arrearsAnswer(student);
        }
        if (q.matches(".*(announcement|notice|news).*")) {
            return announcementsAnswer(student);
        }
        if (q.matches(".*(timetable|schedule|class\\s*today|today.*class).*")) {
            return timetableAnswer(student);
        }
        if (q.matches(".*(material|notes|pdf|ppt|document|study).*")) {
            return materialsAnswer(student);
        }
        if (q.matches(".*(event|upcoming|fest|workshop|seminar).*")) {
            return eventsAnswer(student);
        }
        if (q.matches(".*(profile|domain|skill|leetcode|skillrack|resume|hackathon).*")) {
            return profileAnswer(student);
        }
        return AssistantResponse.builder()
                .answer("I can help with your attendance, marks, arrears, announcements, timetable, study materials, events and profile. "
                        + "Please try one of those questions — for example “What is my attendance percentage?”")
                .intent("UNKNOWN").build();
    }

    private AssistantResponse attendanceAnswer(User s) {
        double pct = academicService.attendancePct(s);
        List<AttendanceSummaryDto> summary = academicService.attendanceSummary(s);
        String ans = pct < 0
                ? "No attendance records have been published for you yet."
                : "Your overall attendance is " + pct + "%.";
        if (!summary.isEmpty()) {
            ans += " Summary: " + summary.stream()
                    .map(x -> "Sem " + (x.getSemester() != null ? x.getSemester() : "?")
                            + " " + x.getAcademicYear() + " = " + x.getPercentage() + "%")
                    .collect(Collectors.joining("; ")) + ".";
        }
        return AssistantResponse.builder().answer(ans).intent("ATTENDANCE").build();
    }

    private AssistantResponse marksAnswer(User s, String q) {
        Integer sem = extractSemester(q);
        List<SubjectMarksDto> marks = academicService.marksForSemester(s, sem);
        if (marks.isEmpty()) {
            return AssistantResponse.builder()
                    .answer("No marks have been published" + (sem != null ? " for semester " + sem : "")
                            + " yet.").intent("MARKS").build();
        }
        // lowest internal subject?
        if (q.contains("lowest") || q.contains("weak") || q.contains("worst")) {
            SubjectMarksDto lowest = marks.stream()
                    .filter(m -> m.getInternalPercentage() != null)
                    .min(Comparator.comparing(SubjectMarksDto::getInternalPercentage))
                    .orElse(null);
            if (lowest == null) {
                return AssistantResponse.builder()
                        .answer("Internal marks are not yet published for comparison.").intent("MARKS").build();
            }
            return AssistantResponse.builder()
                    .answer("Your lowest internal performance is in " + lowest.getSubjectName()
                            + " (" + lowest.getSubjectCode() + ") with "
                            + lowest.getInternalPercentage() + "%.")
                    .intent("MARKS").build();
        }
        List<Map<String, Object>> table = marks.stream().map(m -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("subject", m.getSubjectCode() + " " + m.getSubjectName());
            row.put("internalPct", m.getInternalPercentage() != null ? m.getInternalPercentage() + "%" : "—");
            row.put("semesterExam", m.getSemesterExam() != null
                    ? m.getSemesterExam().getMarks() + "/" + m.getSemesterExam().getMaxMarks() : "—");
            row.put("status", m.getStatus());
            return row;
        }).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Here are your marks" + (sem != null ? " for semester " + sem : "") + ":")
                .intent("MARKS")
                .columns(List.of("subject", "internalPct", "semesterExam", "status"))
                .table(table)
                .build();
    }

    private AssistantResponse arrearsAnswer(User s) {
        long count = academicService.arrearCount(s);
        List<SubjectMarksDto> marks = academicService.marksForSemester(s, null);
        List<String> subjects = marks.stream().filter(SubjectMarksDto::isHasArrear)
                .map(m -> m.getSubjectCode() + " " + m.getSubjectName()).collect(Collectors.toList());
        String ans = count == 0
                ? "You have no active arrears. Great job!"
                : "You have " + count + " active arrear(s)" + (subjects.isEmpty() ? "." : " in: " + String.join(", ", subjects) + ".");
        return AssistantResponse.builder().answer(ans).intent("ARREARS").build();
    }

    private AssistantResponse announcementsAnswer(User s) {
        Integer sem = studentProfileService.getProfile(s).getCurrentSemester();
        List<AnnouncementDto> list = contentService.visibleAnnouncements(s, sem);
        if (list.isEmpty()) {
            return AssistantResponse.builder()
                    .answer("No announcements have been published for your department yet.").intent("ANNOUNCEMENTS").build();
        }
        List<Map<String, Object>> table = list.stream().limit(10).map(a -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("title", a.getTitle());
            row.put("priority", a.getPriority());
            row.put("department", a.getDepartmentName());
            row.put("date", a.getPublishedAt() != null ? a.getPublishedAt().toString().substring(0, 10) : "");
            return row;
        }).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Here are the latest announcements for you:")
                .intent("ANNOUNCEMENTS")
                .columns(List.of("title", "priority", "department", "date"))
                .table(table)
                .build();
    }

    private AssistantResponse timetableAnswer(User s) {
        List<TimetableEntryDto> today = timetableService.todayFor(s);
        if (today.isEmpty()) {
            // fallback: full timetable for current semester
            List<TimetableEntryDto> all = timetableService.forStudentOrStaff(s, null);
            if (all.isEmpty()) {
                return AssistantResponse.builder()
                        .answer("No timetable has been published for your department/semester yet.")
                        .intent("TIMETABLE").build();
            }
            Map<String, List<TimetableEntryDto>> byDay = all.stream()
                    .collect(Collectors.groupingBy(TimetableEntryDto::getDayOfWeek));
            StringBuilder sb = new StringBuilder("No classes scheduled today. Weekly timetable:\n");
            byDay.forEach((day, entries) -> {
                sb.append(day).append(": ");
                sb.append(entries.stream()
                        .map(e -> e.getStartTime() + "-" + e.getEndTime() + " " + e.getSubjectCode())
                        .collect(Collectors.joining(", "))).append("\n");
            });
            return AssistantResponse.builder().answer(sb.toString().trim()).intent("TIMETABLE").build();
        }
        StringBuilder sb = new StringBuilder("Today's classes:\n");
        today.forEach(e -> sb.append(e.getStartTime()).append("-").append(e.getEndTime())
                .append("  ").append(e.getSubjectCode()).append(" ").append(e.getSubjectName())
                .append(e.getClassroom() != null ? " (" + e.getClassroom() + ")" : "")
                .append(e.getFacultyName() != null ? " — " + e.getFacultyName() : "").append("\n"));
        return AssistantResponse.builder().answer(sb.toString().trim()).intent("TIMETABLE").build();
    }

    private AssistantResponse materialsAnswer(User s) {
        Integer sem = studentProfileService.getProfile(s).getCurrentSemester();
        List<StudyMaterialDto> list = contentService.visibleMaterials(s, sem);
        if (list.isEmpty()) {
            return AssistantResponse.builder()
                    .answer("No study materials have been published for your semester yet.").intent("MATERIALS").build();
        }
        List<Map<String, Object>> table = list.stream().limit(10).map(m -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("title", m.getTitle());
            row.put("subject", m.getSubjectCode() != null ? m.getSubjectCode() : "General");
            row.put("faculty", m.getUploadedByName());
            row.put("date", m.getCreatedAt() != null ? m.getCreatedAt().toString().substring(0, 10) : "");
            return row;
        }).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Latest study materials for your semester:")
                .intent("MATERIALS")
                .columns(List.of("title", "subject", "faculty", "date"))
                .table(table)
                .build();
    }

    private AssistantResponse eventsAnswer(User s) {
        List<CampusEventDto> events = contentService.upcomingEvents(s);
        if (events.isEmpty()) {
            return AssistantResponse.builder()
                    .answer("No upcoming college events are scheduled.").intent("EVENTS").build();
        }
        List<Map<String, Object>> table = events.stream().limit(10).map(e -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("event", e.getTitle());
            row.put("date", e.getEventDate() != null ? e.getEventDate().toLocalDate().toString() : "");
            row.put("venue", e.getVenue() != null ? e.getVenue() : "—");
            return row;
        }).collect(Collectors.toList());
        return AssistantResponse.builder()
                .answer("Upcoming college events:")
                .intent("EVENTS")
                .columns(List.of("event", "date", "venue"))
                .table(table)
                .build();
    }

    private AssistantResponse profileAnswer(User s) {
        StudentProfileDto p = studentProfileService.getProfile(s);
        StringBuilder sb = new StringBuilder();
        sb.append("Your profile: ").append(p.getName())
          .append(", ").append(p.getDepartmentName())
          .append(", admission year ").append(p.getAdmissionYear());
        if (p.getCurrentSemester() != null) sb.append(", semester ").append(p.getCurrentSemester());
        sb.append(".\nDomains: primary=").append(p.getPrimaryDomain())
          .append(", secondary=").append(p.getSecondaryDomain())
          .append(", third=").append(p.getThirdDomain()).append(".\n");
        sb.append("Skills: ").append(p.getSkills().isEmpty() ? "none added" : String.join(", ", p.getSkills())).append(".\n");
        sb.append("Coding profiles: LeetCode ")
          .append(p.getCoding() != null && p.getCoding().getLeetcodeUsername() != null
                  ? p.getCoding().getLeetcodeUsername() + (p.getCoding().isLeetcodeVerified() ? " (verified)" : " (self-reported)")
                  : "not added")
          .append("; SkillRack ")
          .append(p.getCoding() != null && p.getCoding().getSkillrackUsername() != null
                  ? p.getCoding().getSkillrackUsername() : "not added").append(".\n");
        sb.append("Resume: ").append(p.isResumeAvailable() ? "uploaded (" + p.getResumeFileName() + ")" : "not uploaded").append(".\n");
        sb.append("Hackathons: ").append(p.getHackathons().isEmpty() ? "none" :
                p.getHackathons().stream().map(h -> h.getName() + " " + h.getYear() + " (" + h.getAchievementType() + ")")
                        .collect(Collectors.joining("; "))).append(".");
        return AssistantResponse.builder().answer(sb.toString().trim()).intent("PROFILE").build();
    }

    private Integer extractSemester(String q) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("semester\\s*(\\d+)", java.util.regex.Pattern.CASE_INSENSITIVE).matcher(q);
        return m.find() ? Integer.parseInt(m.group(1)) : null;
    }
}
