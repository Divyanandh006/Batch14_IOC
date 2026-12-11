package com.campusone.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "users", uniqueConstraints = @UniqueConstraint(columnNames = "email"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Role role;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @Column(name = "admission_year")
    private Integer admissionYear;

    @Column(name = "initial", length = 10)
    private String initial;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "account_status", nullable = false, length = 10)
    private AccountStatus accountStatus = AccountStatus.ACTIVE;

    @Builder.Default
    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword = false;

    /**
     * AES-GCM encrypted initial/default password. Never the login hash and
     * never plaintext — decrypted only for authorized Admin views.
     */
    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "initial_password_enc")
    private byte[] initialPasswordEnc;

    // Nullable so pre-existing rows migrate cleanly; null is treated as UNAVAILABLE.
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "credential_status", length = 20)
    private CredentialStatus credentialStatus = CredentialStatus.UNAVAILABLE;

    @Builder.Default
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Builder.Default
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    /**
     * Request-scoped department override for STAFF cross-department access.
     * Set by controllers after DepartmentAccessService validation; never persisted.
     */
    @Transient
    private Department effectiveDepartment;

    /** Department used for scoping: effective (HOD-granted) dept if set, else home dept. */
    public Department scopeDepartment() {
        return effectiveDepartment != null ? effectiveDepartment : department;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
