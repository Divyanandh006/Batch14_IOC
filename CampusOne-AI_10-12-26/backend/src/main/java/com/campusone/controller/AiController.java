package com.campusone.controller;

import com.campusone.dto.AccountResult;
import com.campusone.dto.AiCommandRequest;
import com.campusone.dto.CreateAccountRequest;
import com.campusone.dto.ParsedAccount;
import com.campusone.service.AccountService;
import com.campusone.service.AiService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/ai")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AiController {

    private final AiService aiService;
    private final AccountService accountService;

    @PostMapping("/parse-command")
    public ResponseEntity<ParsedAccount> parseCommand(@Valid @RequestBody AiCommandRequest request) {
        return ResponseEntity.ok(aiService.parseCommand(request.getCommand()));
    }

    /**
     * Execute account creation after admin confirmation.
     * Accepts the parsed fields (frontend sends back what was previewed).
     */
    @PostMapping("/execute-account-creation")
    public ResponseEntity<AccountResult> execute(@RequestBody CreateAccountRequest request,
                                                 @AuthenticationPrincipal UserDetails admin) {
        return ResponseEntity.ok(accountService.createAccount(request, admin.getUsername(), "AI"));
    }
}
