package com.campusone.repository;

import com.campusone.entity.AccountCreationHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AccountCreationHistoryRepository extends JpaRepository<AccountCreationHistory, Long> {

    Page<AccountCreationHistory> findAllByOrderByCreatedAtDesc(Pageable pageable);

    long countByStatus(String status);
}
