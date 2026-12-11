package com.campusone.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Cross-department access grant: a STAFF member's home department is implicit;
 * rows here represent additional departments granted by that department's HOD.
 * One row per (staff, department); status flips ACTIVE <-> REVOKED so history is kept.
 */
@Entity
@Table(name = "staff_department_access",
        uniqueConstraints = @UniqueConstraint(columnNames = {"staff_id", "department_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StaffDepartmentAccess {

    public enum Status { ACTIVE, REVOKED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "staff_id", nullable = false)
    private User staff;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    /** HOD account that granted this access. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "granted_by_id")
    private User grantedBy;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(nullable = false, length = 20)
    private Status status = Status.ACTIVE;

    @Builder.Default
    @Column(name = "granted_at", nullable = false)
    private Instant grantedAt = Instant.now();

    @Column(name = "revoked_at")
    private Instant revokedAt;
}
