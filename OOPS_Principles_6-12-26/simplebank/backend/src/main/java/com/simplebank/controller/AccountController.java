package com.simplebank.controller;

import com.simplebank.dto.AccountResponse;
import com.simplebank.dto.CreateAccountRequest;
import com.simplebank.service.AccountService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {
    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @PostMapping
    public ResponseEntity<AccountResponse> create(@Valid @RequestBody CreateAccountRequest request) {
        AccountResponse account = accountService.create(request);
        return ResponseEntity.created(URI.create("/api/accounts/" + account.accountNumber())).body(account);
    }

    @GetMapping
    public List<AccountResponse> findAll(@RequestParam(required = false) String q) {
        return accountService.findAll(q);
    }

    @GetMapping("/{accountNumber}")
    public AccountResponse findByNumber(@PathVariable String accountNumber) {
        return accountService.findByNumber(accountNumber);
    }

    @DeleteMapping("/{accountNumber}")
    public ResponseEntity<Void> delete(@PathVariable String accountNumber) {
        accountService.delete(accountNumber);
        return ResponseEntity.noContent().build();
    }
}
