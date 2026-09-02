package com.lifegraph.service;

import com.lifegraph.graph.DijkstraSolver;
import com.lifegraph.graph.HospitalGraph;
import com.lifegraph.model.*;
import com.lifegraph.repository.HospitalRepository;
import com.lifegraph.repository.OrganRepository;
import com.lifegraph.repository.PatientRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class TransitService {

    private final AtomicReference<TransitMission> activeMission = new AtomicReference<>(null);

    private final OrganRepository organRepo;
    private final PatientRepository patientRepo;
    private final HospitalRepository hospitalRepo;
    private final DijkstraSolver dijkstra;
    private final HospitalGraph hospitalGraph;

    public TransitService(OrganRepository organRepo,
                          PatientRepository patientRepo,
                          HospitalRepository hospitalRepo,
                          DijkstraSolver dijkstra,
                          HospitalGraph hospitalGraph) {
        this.organRepo = organRepo;
        this.patientRepo = patientRepo;
        this.hospitalRepo = hospitalRepo;
        this.dijkstra = dijkstra;
        this.hospitalGraph = hospitalGraph;
    }

    public synchronized TransitMission dispatch(Long organId, Long patientId,
                                                Long sourceHospitalId, Long targetHospitalId) {
        Organ organ = null;
        if (organId != null) {
            organ = organRepo.findById(organId).orElse(null);
            if (organ != null) {
                organ.setStatus(OrganStatus.IN_TRANSIT);
                organRepo.save(organ);
                if (sourceHospitalId == null) {
                    sourceHospitalId = organ.getSourceHospitalId();
                }
            }
        }

        Patient patient = null;
        if (patientId != null) {
            patient = patientRepo.findById(patientId).orElse(null);
            if (patient != null) {
                if (targetHospitalId == null) {
                    targetHospitalId = patient.getHospitalId();
                }
            }
        }

        Hospital sourceHospital = sourceHospitalId != null
                ? hospitalRepo.findById(sourceHospitalId).orElse(null)
                : null;
        Hospital targetHospital = targetHospitalId != null
                ? hospitalRepo.findById(targetHospitalId).orElse(null)
                : null;

        long remainingMinutes = (organ != null) ? organ.remainingWindowMinutes() : 240L;
        TransitRoute route = null;
        if (sourceHospitalId != null && targetHospitalId != null) {
            route = dijkstra.findShortestPath(sourceHospitalId, targetHospitalId, remainingMinutes);
        }

        String originName = sourceHospital != null ? sourceHospital.getName() : "Hospital #" + sourceHospitalId;
        String destName = targetHospital != null ? targetHospital.getName() : "Hospital #" + targetHospitalId;

        String distanceStr = route != null ? String.format("%.1f km", route.getTotalDistanceKm()) : "0 km";
        String etaStr = route != null ? String.format("%d min", Math.round(route.getEstimatedMinutes())) : "10 min";
        String organTypeStr = organ != null ? organ.getType().name() : "HEART";

        String missionId = "TRN-" + (System.currentTimeMillis() % 10000);

        TransitMission mission = new TransitMission(
                missionId,
                "DISPATCHED",
                organId,
                patientId,
                sourceHospitalId,
                targetHospitalId,
                originName,
                sourceHospital != null ? sourceHospital.getLatitude() : null,
                sourceHospital != null ? sourceHospital.getLongitude() : null,
                destName,
                targetHospital != null ? targetHospital.getLatitude() : null,
                targetHospital != null ? targetHospital.getLongitude() : null,
                distanceStr,
                etaStr,
                organTypeStr,
                route
        );

        // ── ABDM compliance: embed raw patient PII so frontend can mask it ──
        if (patient != null) {
            mission.setRecipientName(patient.getName());
            mission.setRecipientAbhaId(patient.getAbhaId());
        }

        activeMission.set(mission);
        return mission;
    }

    public TransitMission getActiveMission() {
        return activeMission.get();
    }

    /**
     * Injects live IoT telemetry into the active mission.
     * No-op when there is no active mission.
     */
    public synchronized void updateTelemetry(Double temperature, Boolean sealIntact) {
        TransitMission mission = activeMission.get();
        if (mission != null) {
            if (temperature != null) mission.setContainerTemperature(temperature);
            if (sealIntact  != null) mission.setSealIntact(sealIntact);
        }
    }

    /**
     * Injects a dynamic traffic chokepoint mid-route and re-runs Dijkstra.
     *
     * <ol>
     *   <li>Identifies the node at index {@code floor(path.size / 2)} of the current path.</li>
     *   <li>Applies a 100× time penalty on every graph edge touching that node.</li>
     *   <li>Re-runs Dijkstra from source → destination on the mutated graph.</li>
     *   <li>Patches the active mission's route, distance, and ETA strings in-place
     *       so the next {@code GET /api/transit/active} poll reflects the detour.</li>
     * </ol>
     *
     * @return the ID of the blocked node, or {@code null} when there is no active mission
     *         or the path is too short to have an intermediate node.
     */
    public synchronized Long injectChokepoint() {
        TransitMission mission = activeMission.get();
        if (mission == null || mission.getRoute() == null) return null;

        List<Long> path = mission.getRoute().getPath();
        if (path == null || path.size() < 3) return null; // need at least src → mid → dst

        // Pick the middle intermediate node
        int midIndex = path.size() / 2;
        Long blockedNode = path.get(midIndex);

        // Mutate the live graph — 100× time penalty (baseline is untouched)
        hospitalGraph.penalizeNode(blockedNode, 100.0);

        // Re-run Dijkstra using the organ's actual remaining ischemic window (BUG-010 fix)
        long window = 240L; // fallback when no organ is attached to mission
        if (mission.getOrganId() != null) {
            window = organRepo.findById(mission.getOrganId())
                    .map(Organ::remainingWindowMinutes)
                    .orElse(240L);
        }
        TransitRoute detour = dijkstra.findShortestPath(
                mission.getSourceHospitalId(),
                mission.getTargetHospitalId(),
                window);

        // Update mission fields in-place (object is already stored in AtomicReference)
        mission.setRoute(detour);
        mission.setDistance(String.format("%.1f km", detour.getTotalDistanceKm()));
        mission.setEta(String.format("%d min", Math.round(detour.getEstimatedMinutes())));

        return blockedNode;
    }

    public synchronized boolean completeMission() {
        TransitMission mission = activeMission.get();
        if (mission != null) {
            if (mission.getOrganId() != null) {
                organRepo.findById(mission.getOrganId()).ifPresent(organ -> {
                    organ.setStatus(OrganStatus.DELIVERED);
                    organRepo.save(organ);
                });
            }
            if (mission.getPatientId() != null) {
                patientRepo.findById(mission.getPatientId()).ifPresent(patient -> {
                    patient.setStatus(PatientStatus.TRANSPLANTED);
                    patientRepo.save(patient);
                });
            }
            activeMission.set(null);

            // ── BUG-005 fix: restore graph to baseline weights ─────────────────
            // Erases any chokepoint penalty applied during this mission so the
            // next dispatch always starts from a clean, unpenalised graph state.
            hospitalGraph.restoreOriginalWeights();

            return true;
        }
        return false;
    }
}
