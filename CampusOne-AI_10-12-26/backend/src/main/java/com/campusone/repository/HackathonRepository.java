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
public interface HackathonRepository extends JpaRepository<HackathonAchievement, Long> {
    List<HackathonAchievement> findByStudentIdOrderByYearDesc(Long studentId);
    void deleteByIdAndStudentId(Long id, Long studentId);
    long countByStudentId(Long studentId);
    void deleteByStudentId(Long studentId);
}
