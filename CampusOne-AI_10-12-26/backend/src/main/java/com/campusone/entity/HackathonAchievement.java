package com.campusone.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "hackathon_achievements")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HackathonAchievement {

    public enum AchievementType { WINNER, RUNNER_UP, PARTICIPANT, OTHER }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false)
    private Integer year;

    @Column(name = "project_title", length = 300)
    private String projectTitle;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "achievement_type", nullable = false, length = 20)
    private AchievementType achievementType = AchievementType.PARTICIPANT;

    @Column(name = "certificate_path", length = 500)
    private String certificatePath;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
