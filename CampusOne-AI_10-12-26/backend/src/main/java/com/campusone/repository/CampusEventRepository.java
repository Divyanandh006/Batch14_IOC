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
public interface CampusEventRepository extends JpaRepository<CampusEvent, Long> {
    @Query("select e from CampusEvent e left join fetch e.department where " +
           "(e.department is null or e.department.id = :deptId) and e.eventDate >= :from order by e.eventDate asc")
    List<CampusEvent> findUpcoming(@Param("deptId") Long deptId, @Param("from") java.time.LocalDateTime from);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update CampusEvent e set e.createdBy = :admin where e.createdBy.id = :userId")
    void reassignCreatedBy(@Param("userId") Long userId, @Param("admin") com.campusone.entity.User admin);
}
