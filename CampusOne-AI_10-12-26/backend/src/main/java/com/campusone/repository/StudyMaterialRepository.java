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
public interface StudyMaterialRepository extends JpaRepository<StudyMaterial, Long> {
    @Query("select m from StudyMaterial m left join fetch m.department left join fetch m.subject left join fetch m.uploadedBy " +
           "where m.active = true and (m.department.id = :deptId) and (m.semester = :semester or :semester is null) " +
           "order by m.createdAt desc")
    List<StudyMaterial> findVisible(@Param("deptId") Long deptId, @Param("semester") Integer semester);
    List<StudyMaterial> findByUploadedByIdOrderByCreatedAtDesc(Long uploadedById);
    Optional<StudyMaterial> findByIdAndUploadedById(Long id, Long uploadedById);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update StudyMaterial m set m.uploadedBy = :admin where m.uploadedBy.id = :userId")
    void reassignUploadedBy(@Param("userId") Long userId, @Param("admin") com.campusone.entity.User admin);
}
