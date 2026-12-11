package com.campusone.config;

import com.campusone.entity.*;
import com.campusone.repository.DepartmentRepository;
import com.campusone.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:admin@sece.ac.in}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    private static final String[][] DEPARTMENTS = {
            {"CSE", "Computer Science and Engineering"},
            {"AIML", "Artificial Intelligence and Machine Learning"},
            {"IT", "Information Technology"},
            {"ECE", "Electronics and Communication Engineering"},
            {"EEE", "Electrical and Electronics Engineering"},
            {"MECH", "Mechanical Engineering"},
            {"CIVIL", "Civil Engineering"},
    };

    @Override
    public void run(String... args) {
        for (String[] d : DEPARTMENTS) {
            if (!departmentRepository.existsByCodeIgnoreCase(d[0])) {
                departmentRepository.save(Department.builder()
                        .code(d[0]).name(d[1]).active(true).build());
            }
        }

        if (!userRepository.existsByEmail(adminEmail)) {
            String password = (adminPassword != null && !adminPassword.isBlank())
                    ? adminPassword
                    : generatePassword();
            if (adminPassword == null || adminPassword.isBlank()) {
                log.warn("ADMIN_PASSWORD not set. Generated temporary admin password for {}: {}",
                        adminEmail, password);
                log.warn("Change it immediately after first login.");
            }
            userRepository.save(User.builder()
                    .name("System Administrator")
                    .email(adminEmail)
                    .passwordHash(passwordEncoder.encode(password))
                    .role(Role.ADMIN)
                    .accountStatus(AccountStatus.ACTIVE)
                    .mustChangePassword(true)
                    .build());
            log.info("Seeded admin account: {}", adminEmail);
        }
    }

    private String generatePassword() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder(16);
        for (int i = 0; i < 16; i++) sb.append(chars.charAt(random.nextInt(chars.length())));
        return sb.toString();
    }
}
