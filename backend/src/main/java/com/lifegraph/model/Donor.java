package com.lifegraph.model;

import jakarta.persistence.*;

@Entity
@Table(name = "donors")
public class Donor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private int age;

    @Column(nullable = false)
    private String bloodType;    // e.g. "O+"

    /**
     * HLA (Human Leukocyte Antigen) tissue-typing string.
     * Example format: "A2,A24,B7,B44,DR4,DR15"
     */
    private String hlaType;

    private Long hospitalId;

    // ── Constructors ──────────────────────────────────────────────────────────

    public Donor() {}

    public Donor(String name, int age, String bloodType, String hlaType, Long hospitalId) {
        this.name = name;
        this.age = age;
        this.bloodType = bloodType;
        this.hlaType = hlaType;
        this.hospitalId = hospitalId;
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

    public Long getHospitalId() { return hospitalId; }
    public void setHospitalId(Long hospitalId) { this.hospitalId = hospitalId; }
}
