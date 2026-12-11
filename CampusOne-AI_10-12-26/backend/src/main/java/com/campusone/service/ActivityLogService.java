package com.campusone.service;

import com.campusone.entity.AdminActivityLog;
import com.campusone.repository.AdminActivityLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ActivityLogService {

    private final AdminActivityLogRepository repository;

    @Async
    public void log(String adminEmail, String action, String details) {
        try {
            repository.save(AdminActivityLog.builder()
                    .adminEmail(adminEmail)
                    .action(action)
                    .details(details)
                    .createdAt(java.time.Instant.now())
                    .build());
        } catch (Exception ignored) {
            // logging must never break the main flow
        }
    }
}
