package com.campusone.controller;

import com.campusone.dto.*;
import com.campusone.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/accounts")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AccountController {

    private final AccountService accountService;

    @PostMapping("/create")
    public ResponseEntity<AccountResult> create(@Valid @RequestBody CreateAccountRequest request,
                                                @AuthenticationPrincipal UserDetails admin) {
        return ResponseEntity.ok(accountService.createAccount(request, admin.getUsername(), "MANUAL"));
    }

    @PostMapping("/bulk")
    public ResponseEntity<List<AccountResult>> bulk(@RequestBody BulkCreateRequest request,
                                                    @AuthenticationPrincipal UserDetails admin) {
        String source = request.getSource() != null ? request.getSource() : "MANUAL";
        return ResponseEntity.ok(accountService.createBulk(request.getAccounts(), admin.getUsername(), source));
    }
}
