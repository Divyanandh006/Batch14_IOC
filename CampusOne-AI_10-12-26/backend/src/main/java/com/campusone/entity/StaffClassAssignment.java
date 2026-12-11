package com.campusone.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "staff_class_assignments", uniqueConstraints = @UniqueConstraint(
        columnNames = {"staff_id", "department_id", "semester", "section"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StaffClassAssignment {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "staff_id", nullable = false)
    private User staff;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(nullable = false)
    private Integer semester;

    @Column(length = 10)
    @Builder.Default
    private String section = "A";
}
