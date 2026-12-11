package com.campusone.service;

import com.campusone.dto.AuthResponse;
import com.campusone.dto.ChangePasswordRequest;
import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.RefreshTokenRepository;
import com.campusone.repository.UserRepository;
import com.campusone.security.CustomUserDetailsService;
import com.campusone.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogService activityLogService;

    @Transactional
    public AuthResponse login(String email, String password) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, password));

        User user = userDetailsService.findEntityByEmail(email);
        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw ApiException.unauthorized("Account is inactive");
        }

        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        saveRefreshToken(user, refreshToken);

        activityLogService.log(email, "LOGIN", user.getRole() + " login");
        return toAuthResponse(user, accessToken, refreshToken);
    }

    @Transactional
    public AuthResponse refresh(String refreshToken) {
        if (!jwtService.isValid(refreshToken) || !jwtService.isRefreshToken(refreshToken)) {
            throw ApiException.unauthorized("Invalid refresh token");
        }
        String email = jwtService.getSubject(refreshToken);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> ApiException.unauthorized("User not found"));

        RefreshToken stored = refreshTokenRepository.findByToken(hash(refreshToken))
                .orElseThrow(() -> ApiException.unauthorized("Refresh token not recognised"));
        if (stored.isRevoked() || stored.getExpiryDate().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Refresh token expired or revoked");
        }

        // rotate refresh token
        stored.setRevoked(true);
        String newRefresh = jwtService.generateRefreshToken(user);
        saveRefreshToken(user, newRefresh);

        return toAuthResponse(user, jwtService.generateAccessToken(user), newRefresh);
    }

    @Transactional
    public void logout(String refreshToken, String adminEmail) {
        if (refreshToken != null && jwtService.isValid(refreshToken)) {
            refreshTokenRepository.findByToken(hash(refreshToken))
                    .ifPresent(t -> t.setRevoked(true));
        }
        activityLogService.log(adminEmail, "LOGOUT", "User logged out");
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        // Destroy the encrypted initial credential — admin can never view it again.
        user.setInitialPasswordEnc(null);
        user.setCredentialStatus(CredentialStatus.CHANGED);
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getId());
        activityLogService.log(email, "PASSWORD_CHANGED", "User changed their password");
    }

    private void saveRefreshToken(User user, String rawToken) {
        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .token(hash(rawToken))
                .expiryDate(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()))
                .build());
    }

    private String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private AuthResponse toAuthResponse(User user, String access, String refresh) {
        AuthResponse.UserInfo info = AuthResponse.UserInfo.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .mustChangePassword(user.isMustChangePassword())
                .build();
        if (user.getDepartment() != null) {
            info.setDepartmentCode(user.getDepartment().getCode());
            info.setDepartmentName(user.getDepartment().getName());
        }
        info.setAdmissionYear(user.getAdmissionYear());
        return AuthResponse.builder()
                .accessToken(access)
                .refreshToken(refresh)
                .tokenType("Bearer")
                .user(info)
                .build();
    }
}
