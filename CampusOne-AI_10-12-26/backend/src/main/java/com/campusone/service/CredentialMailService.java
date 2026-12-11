package com.campusone.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class CredentialMailService {

    private final JavaMailSender mailSender;
    private final String smtpHost;

    public CredentialMailService(JavaMailSender mailSender,
                                 @Value("${spring.mail.host:}") String smtpHost) {
        this.mailSender = mailSender;
        this.smtpHost = smtpHost;
    }

    public boolean isConfigured() {
        return smtpHost != null && !smtpHost.isBlank();
    }

    public void sendCredentials(String email, String name, String tempPassword) {
        if (!isConfigured()) {
            log.info("SMTP not configured; skipping credential email to {}", email);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(email);
            message.setSubject("Your CampusOne AI account credentials");
            message.setText("Hello " + name + ",\n\n"
                    + "Your CampusOne AI account has been created.\n"
                    + "Login email: " + email + "\n"
                    + "Temporary password: " + tempPassword + "\n\n"
                    + "You will be required to change your password on first login.");
            mailSender.send(message);
        } catch (Exception e) {
            log.warn("Failed to send credential email to {}: {}", email, e.getMessage());
        }
    }
}
