package com.lifegraph.model;

import java.util.List;

/**
 * Immutable DTO returned by DijkstraSolver.
 * Represents the fastest route between two hospitals.
 */
public class TransitRoute {

    private final Long fromHospitalId;
    private final Long toHospitalId;

    /** Ordered list of hospital IDs along the shortest path */
    private final List<Long> path;

    private final double totalDistanceKm;
    private final double estimatedMinutes;

    /** True if transit time fits within the organ's remaining ischemic window */
    private final boolean feasible;

    /** AMBULANCE | HELICOPTER */
    private final String transportMode;

    public TransitRoute(Long fromHospitalId, Long toHospitalId, List<Long> path,
                        double totalDistanceKm, double estimatedMinutes,
                        boolean feasible, String transportMode) {
        this.fromHospitalId = fromHospitalId;
        this.toHospitalId = toHospitalId;
        this.path = path;
        this.totalDistanceKm = totalDistanceKm;
        this.estimatedMinutes = estimatedMinutes;
        this.feasible = feasible;
        this.transportMode = transportMode;
    }

    // ── Getters ───────────────────────────────────────────────────────────────

    public Long getFromHospitalId() { return fromHospitalId; }
    public Long getToHospitalId() { return toHospitalId; }
    public List<Long> getPath() { return path; }
    public double getTotalDistanceKm() { return totalDistanceKm; }
    public double getEstimatedMinutes() { return estimatedMinutes; }
    public boolean isFeasible() { return feasible; }
    public String getTransportMode() { return transportMode; }
}
