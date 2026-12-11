package com.campusone.repository;

import com.campusone.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;


@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByStudentIdOrderBySessionDateDesc(Long studentId);
    List<Attendance> findByStudentIdAndSubjectId(Long studentId, Long subjectId);
    List<Attendance> findByStudentIdAndSessionDateBetween(Long studentId, LocalDate from, LocalDate to);
    boolean existsByStudentIdAndSubjectIdAndSessionDateAndPeriod(Long studentId, Long subjectId, LocalDate date, String period);
    @Query("select a from Attendance a where a.student.id = :sid and a.subject.id = :subj and a.sessionDate = :date")
    List<Attendance> findSession(@Param("sid") Long sid, @Param("subj") Long subj, @Param("date") LocalDate date);
    @Query("select a.status, count(a) from Attendance a where a.student.id = :sid group by a.status")
    List<Object[]> countByStatusForStudent(@Param("sid") Long sid);
    @Query("select a.subject.id, a.status, count(a) from Attendance a where a.student.id = :sid group by a.subject.id, a.status")
    List<Object[]> attendanceBySubject(@Param("sid") Long sid);
    @Query("select count(a) from Attendance a where a.student.id = :sid and a.subject.id = :subj and a.status <> 'ABSENT'")
    long presentCount(@Param("sid") Long sid, @Param("subj") Long subj);
    @Query("select count(a) from Attendance a where a.student.id = :sid and a.subject.id = :subj")
    long totalCount(@Param("sid") Long sid, @Param("subj") Long subj);

    List<Attendance> findByStudentIdAndSessionDate(Long studentId, LocalDate date);
    List<Attendance> findByStudentIdIn(Collection<Long> studentIds);
    void deleteByStudentId(Long studentId);

    @Modifying
    @Query("update Attendance a set a.markedBy = null where a.markedBy.id = :userId")
    void clearMarkedBy(@Param("userId") Long userId);
}
