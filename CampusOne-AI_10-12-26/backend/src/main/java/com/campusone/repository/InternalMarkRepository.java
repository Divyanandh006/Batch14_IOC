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
public interface InternalMarkRepository extends JpaRepository<InternalMark, Long> {
    List<InternalMark> findByStudentIdAndSemester(Long studentId, Integer semester);
    List<InternalMark> findByStudentId(Long studentId);
    List<InternalMark> findBySubjectIdAndSemester(Long subjectId, Integer semester);
    Optional<InternalMark> findByStudentIdAndSubjectIdAndSemesterAndAssessment(
            Long studentId, Long subjectId, Integer semester, String assessment);
    @Query("select im.student.id, avg(im.marks * 100.0 / im.maxMarks) from InternalMark im where im.semester = :sem group by im.student.id")
    List<Object[]> avgInternalByStudent(@Param("sem") Integer sem);
    @Query("select im.subject.id, avg(im.marks * 100.0 / im.maxMarks) from InternalMark im where im.semester = :sem group by im.subject.id")
    List<Object[]> avgInternalBySubject(@Param("sem") Integer sem);
    void deleteByStudentId(Long studentId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update InternalMark m set m.updatedBy = null where m.updatedBy.id = :userId")
    void clearUpdatedBy(@Param("userId") Long userId);
}
