package com.lifegraph.matching;

import com.lifegraph.graph.DijkstraSolver;
import com.lifegraph.model.*;
import com.lifegraph.repository.DonorRepository;
import com.lifegraph.repository.PatientRepository;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Greedy matching engine: for a given organ + donor, rank all compatible
 * patients by descending composite score.
 *
 * <p>Scoring weights (see {@link CompatibilityScorer}):
 * <pre>
 *   score = 0.40 × HLA match
 *         + 0.40 × urgency (MELD-normalized)
 *         + 0.20 × transit proximity
 * </pre>
 *
 * Blood-type compatibility is a hard filter applied inside the scorer.
 * Only {@code WAITING} patients are considered.
 */
@Component
public class MatchingEngine {

    private final CompatibilityScorer scorer;
    private final DijkstraSolver      dijkstra;
    private final DonorRepository     donorRepo;
    private final PatientRepository   patientRepo;

    public MatchingEngine(CompatibilityScorer scorer, DijkstraSolver dijkstra,
                          DonorRepository donorRepo, PatientRepository patientRepo) {
        this.scorer     = scorer;
        this.dijkstra   = dijkstra;
        this.donorRepo  = donorRepo;
        this.patientRepo = patientRepo;
    }

    /**
     * Rank all WAITING patients for a given organ.
     *
     * @param organ the available organ
     * @return list of {@link MatchResult} sorted by descending score,
     *         feasible matches first
     */
    public List<MatchResult> rankMatches(Organ organ) {

        // Resolve donor — fall back to a synthetic stub when donorId is missing
        Donor donor = null;
        if (organ.getDonorId() != null) {
            donor = donorRepo.findById(organ.getDonorId()).orElse(null);
        }
        if (donor == null) {
            donor = new Donor("Unknown Donor", 30, organ.getBloodType(), "Unknown",
                              organ.getSourceHospitalId());
        }

        List<Patient> candidates = patientRepo.findByNeededOrganTypeAndStatus(
                organ.getType(), PatientStatus.WAITING);

        long remainingMinutes = organ.remainingWindowMinutes();
        List<MatchResult> results = new ArrayList<>();

        for (Patient patient : candidates) {

            // Route: organ source hospital → patient's hospital
            TransitRoute route = dijkstra.findShortestPath(
                    organ.getSourceHospitalId(),
                    patient.getHospitalId(),
                    remainingMinutes);

            double transitMinutes = route.getEstimatedMinutes();
            boolean feasible      = route.isFeasible();

            // Full score breakdown (ABO hard-filter inside scorer)
            CompatibilityScorer.ScoreBreakdown bd =
                    scorer.breakdown(organ, donor, patient, transitMinutes, remainingMinutes);

            if (bd.total() == 0.0) continue;   // ABO-incompatible or wrong organ type

            MatchResult result = new MatchResult(
                    organ.getId(), patient.getId(),
                    bd.total(),
                    bd.hla(), bd.urgency(), bd.transitProximity(),
                    route, feasible);

            results.add(result);
        }

        // Sort: feasible first, then by descending composite score
        results.sort(Comparator
                .comparing(MatchResult::isWithinIschemicWindow).reversed()
                .thenComparingDouble(MatchResult::getCompatibilityScore).reversed());

        return results;
    }
}
