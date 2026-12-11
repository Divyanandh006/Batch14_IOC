package com.campusone.repository;

import com.campusone.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DepartmentRepository extends JpaRepository<Department, Long> {

    Optional<Department> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCase(String code);

    long countByActiveTrue();

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update Department d set d.hod = null where d.hod.id = :userId")
    int clearHod(@org.springframework.data.repository.query.Param("userId") Long userId);
}
