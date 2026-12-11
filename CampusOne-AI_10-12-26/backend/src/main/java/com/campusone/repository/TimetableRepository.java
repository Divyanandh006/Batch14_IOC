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
public interface TimetableRepository extends JpaRepository<TimetableEntry, Long> {
    List<TimetableEntry> findByDepartmentIdAndSemester(Long departmentId, Integer semester);
    List<TimetableEntry> findByDepartmentId(Long departmentId);
    List<TimetableEntry> findByFacultyId(Long facultyId);
    List<TimetableEntry> findByDepartmentIdAndSemesterAndDayOfWeek(Long departmentId, Integer semester, String day);
    List<TimetableEntry> findByDepartmentIdAndSemesterAndSection(Long departmentId, Integer semester, String section);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query(
            "delete from TimetableEntry t where t.department.id = :deptId " +
            "and (:semester is null or t.semester = :semester) " +
            "and (:section is null and t.section is null or t.section = :section)")
    void deleteByDepartmentSemesterSection(@Param("deptId") Long deptId, @Param("semester") Integer semester,
                                           @Param("section") String section);

    @Query("select count(t) from TimetableEntry t where t.department.id = :deptId and t.semester = :semester " +
           "and (:section is null and t.section is null or t.section = :section) and t.dayOfWeek = :day " +
           "and t.startTime < :end and t.endTime > :start and (:excludeId is null or t.id <> :excludeId)")
    long countOverlapping(@Param("deptId") Long deptId, @Param("semester") Integer semester,
                          @Param("section") String section, @Param("day") String day,
                          @Param("start") java.time.LocalTime start, @Param("end") java.time.LocalTime end,
                          @Param("excludeId") Long excludeId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query(
            "update TimetableEntry t set t.faculty = null, t.substituteFaculty = null " +
            "where t.faculty.id = :userId or t.substituteFaculty.id = :userId")
    void clearFacultyReferences(@Param("userId") Long userId);
}
