package com.simplebank.controller;

import com.simplebank.dto.DashboardResponse;
import com.simplebank.dto.MoneyRequest;
import com.simplebank.dto.TransactionResponse;
import com.simplebank.service.AccountService;
import com.simplebank.service.TransactionService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class TransactionController {
    private final TransactionService transactionService;
    private final AccountService accountService;

    public TransactionController(TransactionService transactionService, AccountService accountService) {
        this.transactionService = transactionService;
        this.accountService = accountService;
    }

    @PostMapping("/transactions/deposit")
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionResponse deposit(@Valid @RequestBody MoneyRequest request) {
        return transactionService.deposit(request);
    }

    @PostMapping("/transactions/withdraw")
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionResponse withdraw(@Valid @RequestBody MoneyRequest request) {
        return transactionService.withdraw(request);
    }

    @GetMapping("/transactions")
    public List<TransactionResponse> findAll() {
        return transactionService.findAll();
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard() {
        return new DashboardResponse(accountService.countAccounts(), accountService.totalBalance(),
                transactionService.countTransactions(), transactionService.recent());
    }
}
