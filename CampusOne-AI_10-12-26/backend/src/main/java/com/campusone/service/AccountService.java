package com.campusone.service;

import com.campusone.dto.AccountResult;
import com.campusone.dto.CreateAccountRequest;
import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.AccountCreationHistoryRepository;
import com.campusone.repository.DepartmentRepository;
import com.campusone.repository.UserRepository;
import com.campusone.util.PasswordGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final AccountCreationHistoryRepository historyRepository;
    private final EmailGenerationService emailGenerationService;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogService activityLogService;
    private final CredentialMailService credentialMailService;
    private final CredentialCryptoService credentialCryptoService;

    /**
     * Create a single student/staff account. Returns the generated email and
     * the plaintext temporary password (shown once to the admin).
     */
    @Transactional
    public AccountResult createAccount(CreateAccountRequest request, String adminEmail, String source) {
        Role role;
        try {
            role = Role.valueOf(request.getRole().toUpperCase());
        } catch (Exception e) {
            return AccountResult.fail(request.getName(), null, "Invalid role: " + request.getRole());
        }
        if (role == Role.ADMIN) {
            return AccountResult.fail(request.getName(), null, "Admin accounts cannot be created here");
        }

        Department dept = departmentRepository.findByCodeIgnoreCase(request.getDepartmentCode().trim())
                .orElse(null);
        if (dept == null) {
            return fail(request, adminEmail, source, null,
                    "Unknown department code: " + request.getDepartmentCode());
        }
        if (!dept.isActive()) {
            return fail(request, adminEmail, source, null,
                    "Department '" + dept.getName() + "' is inactive");
        }
        if (role == Role.STUDENT && request.getAdmissionYear() == null) {
            return fail(request, adminEmail, source, null,
                    "Admission year is required for students");
        }

        String email;
        try {
            email = emailGenerationService.generate(
                    request.getName(), role, dept, request.getInitial(), request.getAdmissionYear());
        } catch (ApiException e) {
            return fail(request, adminEmail, source, null, e.getMessage());
        }

        if (userRepository.existsByEmail(email)) {
            return fail(request, adminEmail, source, email,
                    "Duplicate account: " + email + " already exists. Please review.");
        }

        String tempPassword;
        // Password change is optional for all roles — the generated password is
        // the initial credential (still viewable by Admin while AVAILABLE).
        boolean mustChange = false;
        if (role == Role.STUDENT && request.getAdmissionYear() != null) {
            // Strict institutional rule for ALL student accounts (AI, Excel, manual):
            // sece + department code + admission year, e.g. seceaiml2024.
            // The password is computed deterministically — never AI-generated.
            tempPassword = PasswordGenerator.institutionalPassword(dept.getCode(), request.getAdmissionYear());
        } else if ((role == Role.STAFF || role == Role.HOD) && dept.getCode() != null) {
            // Institutional staff rule: sece + department code (lowercase),
            // e.g. AIML -> seceaiml. Deterministic — never random.
            tempPassword = "sece" + dept.getCode().toLowerCase(Locale.ROOT);
        } else {
            tempPassword = PasswordGenerator.generateTemporaryPassword();
        }
        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(tempPassword))
                .role(role)
                .department(dept)
                .admissionYear(role == Role.STUDENT ? request.getAdmissionYear() : null)
                .initial(request.getInitial())
                .accountStatus(AccountStatus.ACTIVE)
                .mustChangePassword(mustChange)
                .build();
        // Store the initial password AES-GCM encrypted — never plaintext, never
        // recoverable from the BCrypt login hash. Admin can view it while AVAILABLE.
        user.setInitialPasswordEnc(credentialCryptoService.encrypt(tempPassword));
        user.setCredentialStatus(CredentialStatus.AVAILABLE);
        userRepository.save(user);

        historyRepository.save(AccountCreationHistory.builder()
                .userId(user.getId())
                .adminEmail(adminEmail)
                .role(role.name())
                .name(user.getName())
                .email(email)
                .source(source == null ? "MANUAL" : source)
                .status("SUCCESS")
                .message("Account created")
                .createdAt(java.time.Instant.now())
                .build());

        activityLogService.log(adminEmail, "ACCOUNT_CREATED",
                role + " account created: " + email);

        if (Boolean.TRUE.equals(request.getSendEmail())) {
            credentialMailService.sendCredentials(email, user.getName(), tempPassword);
        }

        AccountResult result = AccountResult.ok(user.getName(), email);
        result.setTemporaryPassword(tempPassword);
        return result;
    }

    @Transactional
    public List<AccountResult> createBulk(List<CreateAccountRequest> requests, String adminEmail, String source) {
        List<AccountResult> results = new ArrayList<>();
        if (requests == null) {
            return results;
        }
        for (CreateAccountRequest req : requests) {
            results.add(createAccount(req, adminEmail, source));
        }
        return results;
    }

    private AccountResult fail(CreateAccountRequest req, String adminEmail, String source,
                               String email, String message) {
        historyRepository.save(AccountCreationHistory.builder()
                .adminEmail(adminEmail)
                .role(req.getRole() == null ? "UNKNOWN" : req.getRole().toUpperCase())
                .name(req.getName() == null ? "" : req.getName())
                .email(email == null ? "" : email)
                .source(source == null ? "MANUAL" : source)
                .status("FAILED")
                .message(message)
                .createdAt(java.time.Instant.now())
                .build());
        return AccountResult.fail(req.getName(), email, message);
    }
}
