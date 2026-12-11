package com.campusone.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "staff_subject_assignments", uniqueConstraints = @UniqueConstraint(
        columnNames = {"staff_id", "subject_id", "semester"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StaffSubjectAssignment {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "staff_id", nullable = false)
    private User staff;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "subject_id", nullable = false)
    private Subject subject;

    @Column(nullable = false)
    private Integer semester;

    @Column(length = 10)
    private String section;
}
