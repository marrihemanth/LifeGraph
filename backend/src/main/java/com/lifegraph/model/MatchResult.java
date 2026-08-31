package com.lifegraph.model;

import java.time.LocalDateTime;

/**
 * DTO representing a ranked organ–patient match, including the optimal transit
 * route computed by Dijkstra and a per-component score breakdown.
 *
 * <p>Scoring weights (must sum to 1.0):
 * <pre>
 *   score = 0.40 × hlaScore
 *         + 0.40 × urgencyScore
 *         + 0.20 × transitProximityScore
 * </pre>
 */
public class MatchResult {

    private Long organId;
    private Long patientId;

    /** Full patient name — visible to clinical staff; masked in driver view */
    private String patientName;

    /** ABDM ABHA identifier — full value for hospital view, masked for driver */
    private String abhaId;

    /** Combined compatibility score: 0.0 (worst) – 1.0 (perfect) */
    private double compatibilityScore;

    // ── Per-component breakdown scores (each in [0, 1]) ──────────────────────
    /** Fraction of HLA alleles that match across A, B, DR loci (0–1). */
    private double hlaScore;

    /** Normalized MELD/urgency score of the patient (0–1). */
    private double urgencyScore;

    /** Proximity bonus — inverse of transit time relative to ischemic window (0–1). */
    private double transitProximityScore;

    private TransitRoute route;
    private boolean withinIschemicWindow;
    private LocalDateTime matchedAt;

    // ── Constructors ──────────────────────────────────────────────────────────

    public MatchResult() {}

    public MatchResult(Long organId, Long patientId, double compatibilityScore,
                       double hlaScore, double urgencyScore, double transitProximityScore,
                       TransitRoute route, boolean withinIschemicWindow) {
        this.organId               = organId;
        this.patientId             = patientId;
        this.compatibilityScore    = compatibilityScore;
        this.hlaScore              = hlaScore;
        this.urgencyScore          = urgencyScore;
        this.transitProximityScore = transitProximityScore;
        this.route                 = route;
        this.withinIschemicWindow  = withinIschemicWindow;
        this.matchedAt             = LocalDateTime.now();
    }

    // ── Getters / Setters ─────────────────────────────────────────────────────

    public Long getOrganId() { return organId; }
    public void setOrganId(Long organId) { this.organId = organId; }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public String getAbhaId() { return abhaId; }
    public void setAbhaId(String abhaId) { this.abhaId = abhaId; }

    public double getCompatibilityScore() { return compatibilityScore; }
    public void setCompatibilityScore(double c) { this.compatibilityScore = c; }

    public double getHlaScore() { return hlaScore; }
    public void setHlaScore(double hlaScore) { this.hlaScore = hlaScore; }

    public double getUrgencyScore() { return urgencyScore; }
    public void setUrgencyScore(double urgencyScore) { this.urgencyScore = urgencyScore; }

    public double getTransitProximityScore() { return transitProximityScore; }
    public void setTransitProximityScore(double s) { this.transitProximityScore = s; }

    public TransitRoute getRoute() { return route; }
    public void setRoute(TransitRoute route) { this.route = route; }

    public boolean isWithinIschemicWindow() { return withinIschemicWindow; }
    public void setWithinIschemicWindow(boolean w) { this.withinIschemicWindow = w; }

    public LocalDateTime getMatchedAt() { return matchedAt; }
    public void setMatchedAt(LocalDateTime matchedAt) { this.matchedAt = matchedAt; }
}

