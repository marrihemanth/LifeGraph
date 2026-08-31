package com.lifegraph.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "organs")
public class Organ {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrganType type;

    @Column(nullable = false)
    private String bloodType;   // e.g. "O+", "A-"

    @Column(nullable = false)
    private LocalDateTime harvestTime;

    /** Maximum hours this organ can survive outside a body */
    private int ischemicWindowHours;

    @Enumerated(EnumType.STRING)
    private OrganStatus status = OrganStatus.AVAILABLE;

    private Long donorId;
    private Long sourceHospitalId;

    // ── Constructors ──────────────────────────────────────────────────────────

    public Organ() {}

    public Organ(OrganType type, String bloodType, LocalDateTime harvestTime, Long donorId,
                 Long sourceHospitalId) {
        this.type = type;
        this.bloodType = bloodType;
        this.harvestTime = harvestTime;
        this.ischemicWindowHours = type.defaultIschemicWindowHours();
        this.donorId = donorId;
        this.sourceHospitalId = sourceHospitalId;
        this.status = OrganStatus.AVAILABLE;
    }

    /** Remaining ischemic window in minutes from now */
    public long remainingWindowMinutes() {
        LocalDateTime deadline = harvestTime.plusHours(ischemicWindowHours);
        long remaining = java.time.Duration.between(LocalDateTime.now(), deadline).toMinutes();
        return Math.max(0, remaining);
    }

    // ── Getters / Setters ─────────────────────────────────────────────────────

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public OrganType getType() { return type; }
    public void setType(OrganType type) { this.type = type; }

    public String getBloodType() { return bloodType; }
    public void setBloodType(String bloodType) { this.bloodType = bloodType; }

    public LocalDateTime getHarvestTime() { return harvestTime; }
    public void setHarvestTime(LocalDateTime harvestTime) { this.harvestTime = harvestTime; }

    public int getIschemicWindowHours() { return ischemicWindowHours; }
    public void setIschemicWindowHours(int ischemicWindowHours) {
        this.ischemicWindowHours = ischemicWindowHours;
    }

    public OrganStatus getStatus() { return status; }
    public void setStatus(OrganStatus status) { this.status = status; }

    public Long getDonorId() { return donorId; }
    public void setDonorId(Long donorId) { this.donorId = donorId; }

    public Long getSourceHospitalId() { return sourceHospitalId; }
    public void setSourceHospitalId(Long sourceHospitalId) {
        this.sourceHospitalId = sourceHospitalId;
    }
}
