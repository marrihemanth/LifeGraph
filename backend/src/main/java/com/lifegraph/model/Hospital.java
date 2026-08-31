package com.lifegraph.model;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "hospitals")
public class Hospital {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String address;
    private double latitude;
    private double longitude;

    /**
     * Organ types this hospital can handle (e.g. HEART, KIDNEY).
     * Stored as a separate collection table.
     */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "hospital_organ_types", joinColumns = @JoinColumn(name = "hospital_id"))
    @Column(name = "organ_type")
    private List<String> supportedOrganTypes = new ArrayList<>();

    // ── Constructors ──────────────────────────────────────────────────────────

    public Hospital() {}

    public Hospital(String name, String address, double latitude, double longitude,
                    List<String> supportedOrganTypes) {
        this.name = name;
        this.address = address;
        this.latitude = latitude;
        this.longitude = longitude;
        this.supportedOrganTypes = supportedOrganTypes;
    }

    // ── Getters / Setters ─────────────────────────────────────────────────────

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }

    public List<String> getSupportedOrganTypes() { return supportedOrganTypes; }
    public void setSupportedOrganTypes(List<String> supportedOrganTypes) {
        this.supportedOrganTypes = supportedOrganTypes;
    }
}
