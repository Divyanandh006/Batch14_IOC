package com.simplebank.service;

import com.simplebank.dto.MoneyRequest;
import com.simplebank.dto.TransactionResponse;
import com.simplebank.entity.Account;
import com.simplebank.entity.BankTransaction;
import com.simplebank.entity.TransactionType;
import com.simplebank.exception.ResourceNotFoundException;
import com.simplebank.repository.AccountRepository;
import com.simplebank.repository.TransactionRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TransactionService {
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public TransactionService(AccountRepository accountRepository, TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public TransactionResponse deposit(MoneyRequest request) {
        Account account = lockAccount(request.accountNumber());
        account.deposit(request.amount());
        return TransactionResponse.from(transactionRepository.save(
                new BankTransaction(account, TransactionType.DEPOSIT, request.amount())));
    }

    @Transactional
    public TransactionResponse withdraw(MoneyRequest request) {
        Account account = lockAccount(request.accountNumber());
        account.withdraw(request.amount());
        return TransactionResponse.from(transactionRepository.save(
                new BankTransaction(account, TransactionType.WITHDRAWAL, request.amount())));
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> findAll() {
        return transactionRepository.findAllByOrderByTransactionDateDesc().stream()
                .map(TransactionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> recent() {
        return transactionRepository.findTop5ByOrderByTransactionDateDesc().stream()
                .map(TransactionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countTransactions() {
        return transactionRepository.countBy();
    }

    private Account lockAccount(String accountNumber) {
        return accountRepository.findByAccountNumberForUpdate(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account " + accountNumber + " was not found."));
    }
}
