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
public interface StaffClassAssignmentRepository extends JpaRepository<StaffClassAssignment, Long> {
    @Query("select a from StaffClassAssignment a join fetch a.department where a.staff.id = :staffId")
    List<StaffClassAssignment> findByStaffId(@Param("staffId") Long staffId);
    void deleteByStaffId(Long staffId);
}
