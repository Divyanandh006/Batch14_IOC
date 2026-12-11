package com.campusone.repository;

import com.campusone.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;


@Repository
public interface SemesterMarkRepository extends JpaRepository<SemesterMark, Long> {
    List<SemesterMark> findByStudentIdAndSemester(Long studentId, Integer semester);
    List<SemesterMark> findByStudentId(Long studentId);
    List<SemesterMark> findBySubjectIdAndSemester(Long subjectId, Integer semester);
    Optional<SemesterMark> findByStudentIdAndSubjectIdAndSemester(Long studentId, Long subjectId, Integer semester);
    @Query("select sm.student.id, avg(sm.marks * 100.0 / sm.maxMarks) from SemesterMark sm where sm.semester = :sem and sm.marks is not null and sm.maxMarks is not null group by sm.student.id")
    List<Object[]> avgSemByStudent(@Param("sem") Integer sem);
    @Query("select sm.subject.id, avg(sm.marks * 100.0 / sm.maxMarks) from SemesterMark sm where sm.semester = :sem and sm.marks is not null and sm.maxMarks is not null group by sm.subject.id")
    List<Object[]> avgSemBySubject(@Param("sem") Integer sem);
    void deleteByStudentId(Long studentId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update SemesterMark m set m.updatedBy = null where m.updatedBy.id = :userId")
    void clearUpdatedBy(@Param("userId") Long userId);
}
