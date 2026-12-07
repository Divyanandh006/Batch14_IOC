package com.simplebank.service;

import com.simplebank.dto.AccountResponse;
import com.simplebank.dto.CreateAccountRequest;
import com.simplebank.entity.Account;
import com.simplebank.entity.AccountType;
import com.simplebank.entity.BankTransaction;
import com.simplebank.entity.CurrentAccount;
import com.simplebank.entity.SavingsAccount;
import com.simplebank.entity.TransactionType;
import com.simplebank.exception.ResourceNotFoundException;
import com.simplebank.repository.AccountRepository;
import com.simplebank.repository.TransactionRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public AccountService(AccountRepository accountRepository, TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public AccountResponse create(CreateAccountRequest request) {
        Account account = request.accountType() == AccountType.SAVINGS
                ? new SavingsAccount(generateAccountNumber(), request.customerName().trim(), request.email().trim(),
                        request.phone().trim(), request.initialDeposit())
                : new CurrentAccount(generateAccountNumber(), request.customerName().trim(), request.email().trim(),
                        request.phone().trim(), request.initialDeposit());
        Account savedAccount = accountRepository.save(account);
        if (request.initialDeposit().signum() > 0) {
            transactionRepository.save(new BankTransaction(savedAccount, TransactionType.DEPOSIT, request.initialDeposit()));
        }
        return AccountResponse.from(savedAccount);
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> findAll(String query) {
        String normalizedQuery = query == null ? "" : query.trim().toLowerCase();
        return accountRepository.findAll().stream()
                .filter(account -> normalizedQuery.isEmpty()
                        || account.getAccountNumber().toLowerCase().contains(normalizedQuery)
                        || account.getCustomerName().toLowerCase().contains(normalizedQuery))
                .map(AccountResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse findByNumber(String accountNumber) {
        return AccountResponse.from(findAccount(accountNumber));
    }

    @Transactional
    public void delete(String accountNumber) {
        Account account = findAccount(accountNumber);
        if (!account.hasZeroBalance()) {
            throw new IllegalArgumentException("An account can only be deleted when its balance is zero.");
        }
        transactionRepository.deleteByAccountId(account.getId());
        accountRepository.delete(account);
    }

    public Account findAccount(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account " + accountNumber + " was not found."));
    }

    @Transactional(readOnly = true)
    public long countAccounts() {
        return accountRepository.countAccounts();
    }

    @Transactional(readOnly = true)
    public BigDecimal totalBalance() {
        return accountRepository.sumBalances();
    }

    private String generateAccountNumber() {
        for (int attempt = 0; attempt < 10; attempt++) {
            String accountNumber = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
            if (!accountRepository.existsByAccountNumber(accountNumber)) {
                return accountNumber;
            }
        }
        throw new IllegalStateException("Could not generate a unique account number. Please try again.");
    }
}
