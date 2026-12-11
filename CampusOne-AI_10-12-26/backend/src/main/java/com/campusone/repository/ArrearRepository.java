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
public interface ArrearRepository extends JpaRepository<Arrear, Long> {
    List<Arrear> findByStudentIdAndStatus(Long studentId, Arrear.Status status);
    List<Arrear> findByStudentId(Long studentId);
    long countByStudentIdAndStatus(Long studentId, Arrear.Status status);
    @Query("select a.student.id, count(a) from Arrear a where a.status = 'ACTIVE' group by a.student.id")
    List<Object[]> activeArrearCounts();
    @Query("select a.subject.id, count(a) from Arrear a where a.status = 'ACTIVE' group by a.subject.id")
    List<Object[]> activeArrearsBySubject();
    void deleteByStudentId(Long studentId);
}
