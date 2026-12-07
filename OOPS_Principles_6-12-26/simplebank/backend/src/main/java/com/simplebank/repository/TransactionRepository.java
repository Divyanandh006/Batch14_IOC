package com.simplebank.repository;

import com.simplebank.entity.BankTransaction;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransactionRepository extends JpaRepository<BankTransaction, Long> {
    List<BankTransaction> findAllByOrderByTransactionDateDesc();

    List<BankTransaction> findTop5ByOrderByTransactionDateDesc();

    long countBy();

    void deleteByAccountId(Long accountId);
}
