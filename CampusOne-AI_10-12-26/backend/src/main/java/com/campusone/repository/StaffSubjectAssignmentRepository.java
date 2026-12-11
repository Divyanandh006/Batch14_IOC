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
public interface StaffSubjectAssignmentRepository extends JpaRepository<StaffSubjectAssignment, Long> {
    @Query("select a from StaffSubjectAssignment a join fetch a.subject where a.staff.id = :staffId")
    List<StaffSubjectAssignment> findByStaffId(@Param("staffId") Long staffId);
    @Query("select a from StaffSubjectAssignment a join fetch a.subject where a.staff.id = :staffId and a.semester = :semester")
    List<StaffSubjectAssignment> findByStaffIdAndSemester(@Param("staffId") Long staffId, @Param("semester") Integer semester);
    boolean existsByStaffIdAndSubjectIdAndSemester(Long staffId, Long subjectId, Integer semester);
    void deleteByStaffIdAndSubjectIdAndSemester(Long staffId, Long subjectId, Integer semester);
    void deleteByStaffId(Long staffId);
}
