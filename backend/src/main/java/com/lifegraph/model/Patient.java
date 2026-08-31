package com.lifegraph.model;

import jakarta.persistence.*;

@Entity
@Table(name = "patients")
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private int age;

    @Column(nullable = false)
    private String bloodType;

    /**
     * HLA tissue-typing string.
     * Example format: "A2,A24,B7,B44,DR4,DR15"
     */
    private String hlaType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrganType neededOrganType;

    /**
     * Clinical urgency: 1 (stable) – 10 (critical).
     * Higher scores are weighted more heavily in matching.
     */
    @Column(nullable = false)
    private int urgencyScore;

    private Long hospitalId;

    /** Ayushman Bharat Digital Mission — 14-digit health account identifier */
    @Column(name = "abha_id")
    private String abhaId;

    @Enumerated(EnumType.STRING)
    private PatientStatus status = PatientStatus.WAITING;

    // ── Constructors ──────────────────────────────────────────────────────────

    public Patient() {}

    public Patient(String name, int age, String bloodType, String hlaType,
                   OrganType neededOrganType, int urgencyScore, Long hospitalId) {
        this.name = name;
        this.age = age;
        this.bloodType = bloodType;
        this.hlaType = hlaType;
        this.neededOrganType = neededOrganType;
        this.urgencyScore = urgencyScore;
        this.hospitalId = hospitalId;
        this.status = PatientStatus.WAITING;
    }

    // ── Getters / Setters ─────────────────────────────────────────────────────

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public int getAge() { return age; }
    public void setAge(int age) { this.age = age; }

    public String getBloodType() { return bloodType; }
    public void setBloodType(String bloodType) { this.bloodType = bloodType; }

    public String getHlaType() { return hlaType; }
    public void setHlaType(String hlaType) { this.hlaType = hlaType; }

    public OrganType getNeededOrganType() { return neededOrganType; }
    public void setNeededOrganType(OrganType neededOrganType) {
        this.neededOrganType = neededOrganType;
    }

    public int getUrgencyScore() { return urgencyScore; }
    public void setUrgencyScore(int urgencyScore) { this.urgencyScore = urgencyScore; }

    public Long getHospitalId() { return hospitalId; }
    public void setHospitalId(Long hospitalId) { this.hospitalId = hospitalId; }

    public String getAbhaId() { return abhaId; }
    public void setAbhaId(String abhaId) { this.abhaId = abhaId; }

    public PatientStatus getStatus() { return status; }
    public void setStatus(PatientStatus status) { this.status = status; }
}
