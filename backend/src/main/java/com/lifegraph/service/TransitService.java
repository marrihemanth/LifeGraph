package com.lifegraph.service;

import com.lifegraph.graph.DijkstraSolver;
import com.lifegraph.model.*;
import com.lifegraph.repository.HospitalRepository;
import com.lifegraph.repository.OrganRepository;
import com.lifegraph.repository.PatientRepository;
import org.springframework.stereotype.Service;

import java.util.concurrent.atomic.AtomicReference;

@Service
public class TransitService {

    private final AtomicReference<TransitMission> activeMission = new AtomicReference<>(null);

    private final OrganRepository organRepo;
    private final PatientRepository patientRepo;
    private final HospitalRepository hospitalRepo;
    private final DijkstraSolver dijkstra;

    public TransitService(OrganRepository organRepo,
                          PatientRepository patientRepo,
                          HospitalRepository hospitalRepo,
                          DijkstraSolver dijkstra) {
        this.organRepo = organRepo;
        this.patientRepo = patientRepo;
        this.hospitalRepo = hospitalRepo;
        this.dijkstra = dijkstra;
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
            return true;
        }
        return false;
    }
}
