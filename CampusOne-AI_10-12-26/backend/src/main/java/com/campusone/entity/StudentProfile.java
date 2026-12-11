package com.campusone.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "student_profiles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StudentProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(length = 20)
    private String phone;

    @Column(name = "register_number", length = 30)
    private String registerNumber;

    @Column(name = "date_of_birth")
    private java.time.LocalDate dateOfBirth;

    @Column(name = "address", length = 500)
    private String address;

    @Column(name = "profile_image_path", length = 500)
    private String profileImagePath;

    @Column(name = "current_semester")
    private Integer currentSemester;

    @Column(name = "primary_domain", length = 100)
    private String primaryDomain;

    @Column(name = "secondary_domain", length = 100)
    private String secondaryDomain;

    @Column(name = "third_domain", length = 100)
    private String thirdDomain;

    // Coding profiles (self-reported unless verified)
    @Column(name = "leetcode_username", length = 100)
    private String leetcodeUsername;

    @Column(name = "leetcode_url", length = 300)
    private String leetcodeUrl;

    @Column(name = "leetcode_rank", length = 100)
    private String leetcodeRank;

    @Column(name = "leetcode_solved")
    private Integer leetcodeSolved;

    @Column(name = "leetcode_verified", nullable = false)
    @Builder.Default
    private boolean leetcodeVerified = false;

    @Column(name = "skillrack_username", length = 100)
    private String skillrackUsername;

    @Column(name = "skillrack_url", length = 300)
    private String skillrackUrl;

    @Column(name = "skillrack_stats", length = 300)
    private String skillrackStats;

    // Resume
    @Column(name = "resume_path", length = 500)
    private String resumePath;

    @Column(name = "resume_file_name", length = 255)
    private String resumeFileName;

    @Column(name = "resume_uploaded_at")
    private Instant resumeUploadedAt;

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void onUpdate() { this.updatedAt = Instant.now(); }
}
