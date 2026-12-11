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
public interface SubjectRepository extends JpaRepository<Subject, Long> {
    List<Subject> findByDepartmentIdAndSemester(Long departmentId, Integer semester);
    List<Subject> findByDepartmentId(Long departmentId);
    Optional<Subject> findByCodeIgnoreCase(String code);
}
