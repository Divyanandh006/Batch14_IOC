package com.campusone.repository;

import com.campusone.entity.StaffDepartmentAccess;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StaffDepartmentAccessRepository extends JpaRepository<StaffDepartmentAccess, Long> {

    List<StaffDepartmentAccess> findByStaffId(Long staffId);

    List<StaffDepartmentAccess> findByDepartmentId(Long departmentId);

    Optional<StaffDepartmentAccess> findByStaffIdAndDepartmentId(Long staffId, Long departmentId);

    List<StaffDepartmentAccess> findByStaffIdAndStatus(Long staffId, StaffDepartmentAccess.Status status);

    List<StaffDepartmentAccess> findByDepartmentIdAndStatus(Long departmentId, StaffDepartmentAccess.Status status);

    void deleteByStaffId(Long staffId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update StaffDepartmentAccess a set a.grantedBy = null where a.grantedBy.id = :userId")
    int clearGrantedBy(@org.springframework.data.repository.query.Param("userId") Long userId);
}
