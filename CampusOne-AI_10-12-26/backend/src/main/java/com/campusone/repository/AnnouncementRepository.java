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
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    @Query("select a from Announcement a left join fetch a.department left join fetch a.publishedBy " +
           "where (a.department is null or a.department.id = :deptId) " +
           "and (a.targetSemester is null or a.targetSemester = :semester or :semester is null) " +
           "order by a.publishedAt desc")
    List<Announcement> findVisible(@Param("deptId") Long deptId, @Param("semester") Integer semester);
    List<Announcement> findAllByOrderByPublishedAtDesc();

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update Announcement a set a.publishedBy = :admin where a.publishedBy.id = :userId")
    void reassignPublishedBy(@Param("userId") Long userId, @Param("admin") com.campusone.entity.User admin);
}
