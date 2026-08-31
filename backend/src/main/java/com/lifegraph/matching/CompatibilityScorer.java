package com.lifegraph.matching;

import com.lifegraph.model.Donor;
import com.lifegraph.model.Organ;
import com.lifegraph.model.Patient;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * Computes a composite compatibility score [0.0, 1.0] between a donor organ
 * and a patient waiting for a transplant, and exposes per-component breakdown.
 *
 * <pre>
 * score = 0.40 × hlaScore
 *       + 0.40 × urgencyScore
 *       + 0.20 × transitProximityScore
 * </pre>
 *
 * Blood-type compatibility is a hard filter — an incompatible ABO pair returns
 * a zero total score and the patient is excluded from ranking.
 */
@Component
public class CompatibilityScorer {

    // ── Weights (must sum to 1.0) ─────────────────────────────────────────────
    public static final double W_HLA      = 0.40;
    public static final double W_URGENCY  = 0.40;
    public static final double W_TRANSIT  = 0.20;

    /**
     * Immutable breakdown of individual score components.
     *
     * @param hla              HLA allele match fraction [0, 1]
     * @param urgency          Normalized urgency [0, 1]
     * @param transitProximity Transit proximity bonus [0, 1]
     * @param total            Weighted composite [0, 1]; 0.0 means ABO-incompatible
     */
    public record ScoreBreakdown(double hla, double urgency, double transitProximity, double total) {
        public static ScoreBreakdown incompatible() {
            return new ScoreBreakdown(0, 0, 0, 0);
        }
    }

    /**
     * Compute full breakdown for a donor-organ → patient pair.
     *
     * @param organ                the harvested organ
     * @param donor                the donor (provides blood type and HLA)
     * @param patient              the candidate patient
     * @param transitMinutes       actual transit time from Dijkstra (minutes)
     * @param ischemicWindowMinutes organ's remaining ischemic window (minutes)
     * @return ScoreBreakdown; total == 0.0 if ABO-incompatible
     */
    public ScoreBreakdown breakdown(Organ organ, Donor donor, Patient patient,
                                    double transitMinutes, long ischemicWindowMinutes) {
        // Hard filter: wrong organ type
        if (organ.getType() != patient.getNeededOrganType()) {
            return ScoreBreakdown.incompatible();
        }

        // Hard filter: ABO incompatibility
        if (!bloodTypeMatch(donor.getBloodType(), patient.getBloodType())) {
            return ScoreBreakdown.incompatible();
        }

        double hla     = hlaScore(donor.getHlaType(), patient.getHlaType());
        double urgency = normalizedUrgency(patient.getUrgencyScore());

        // Transit proximity: 1.0 when instantaneous, 0.0 when transit exhausts the window
        double proximity = ischemicWindowMinutes > 0
                ? Math.max(0.0, 1.0 - (transitMinutes / ischemicWindowMinutes))
                : 0.0;

        double total = W_HLA * hla + W_URGENCY * urgency + W_TRANSIT * proximity;
        return new ScoreBreakdown(hla, urgency, proximity, total);
    }

    /**
     * Legacy convenience method returning only the total score.
     * Kept for backward compatibility with MatchService.confirmMatch.
     */
    public double score(Organ organ, Donor donor, Patient patient) {
        // Transit proximity unknown — pass 0 / 1 so proximity = 1 (best case)
        return breakdown(organ, donor, patient, 0, 1).total();
    }

    // ── Blood-type compatibility (ABO + Rh) ───────────────────────────────────

    /**
     * Returns {@code true} if the donor's blood type is compatible with the patient.
     * O- is the universal donor; AB+ is the universal recipient.
     */
    boolean bloodTypeMatch(String donorType, String patientType) {
        if (donorType == null || patientType == null) return false;

        String d = donorType.toUpperCase().trim();
        String p = patientType.toUpperCase().trim();

        if (d.equals(p)) return true;
        if (d.equals("O-")) return true;                        // universal donor
        if (d.equals("O+")) return p.endsWith("+");             // O+ → Rh+ only

        String dABO = aboGroup(d);
        String pABO = aboGroup(p);
        boolean rhOk = rhCompatible(d, p);

        if (dABO.equals("A")  && pABO.equals("AB") && rhOk) return true;
        if (dABO.equals("B")  && pABO.equals("AB") && rhOk) return true;
        if (dABO.equals("AB") && pABO.equals("AB") && rhOk) return true;

        return false;
    }

    private String aboGroup(String bt) {
        return bt.replace("+", "").replace("-", "");
    }

    private boolean rhCompatible(String donor, String patient) {
        if (donor.endsWith("-")) return true;           // Rh- donor → safe for all
        return patient.endsWith("+");                   // Rh+ donor → Rh+ recipient only
    }

    // ── HLA scoring ───────────────────────────────────────────────────────────

    /**
     * Counts matching HLA alleles between donor and patient.
     * Format: "A2,A24,B7,B44,DR4,DR15" (comma-separated).
     *
     * @return fraction of shared alleles: [0, 1]
     */
    double hlaScore(String donorHla, String patientHla) {
        if (donorHla == null || patientHla == null
                || donorHla.isBlank() || patientHla.isBlank()) {
            return 0.0;
        }

        Set<String> donorSet   = new HashSet<>(Arrays.asList(donorHla.split(",")));
        Set<String> patientSet = new HashSet<>(Arrays.asList(patientHla.split(",")));

        long matches = donorSet.stream().filter(patientSet::contains).count();
        int  maxAlleles = Math.max(donorSet.size(), patientSet.size());
        return maxAlleles == 0 ? 0.0 : (double) matches / maxAlleles;
    }

    // ── Urgency normalization ─────────────────────────────────────────────────

    /** Maps urgency [1, 10] → [0.1, 1.0] linearly. */
    double normalizedUrgency(int urgency) {
        int clamped = Math.max(1, Math.min(10, urgency));
        return clamped / 10.0;
    }
}
