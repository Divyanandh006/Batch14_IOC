package com.campusone.repository;

import com.campusone.entity.AdminActivityLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdminActivityLogRepository extends JpaRepository<AdminActivityLog, Long> {

    Page<AdminActivityLog> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<AdminActivityLog> findTop10ByOrderByCreatedAtDesc();
}
