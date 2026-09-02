package com.lifegraph.controller;

import com.lifegraph.model.TransitMission;
import com.lifegraph.service.TransitService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/transit")
// CORS centralised in SecurityConfig — no @CrossOrigin needed
public class TransitController {

    private final TransitService transitService;

    public TransitController(TransitService transitService) {
        this.transitService = transitService;
    }

    public static class DispatchRequest {
        private Long organId;
        private Long patientId;
        private Long sourceHospitalId;
        private Long targetHospitalId;

        public Long getOrganId() { return organId; }
        public void setOrganId(Long organId) { this.organId = organId; }

        public Long getPatientId() { return patientId; }
        public void setPatientId(Long patientId) { this.patientId = patientId; }

        public Long getSourceHospitalId() { return sourceHospitalId; }
        public void setSourceHospitalId(Long sourceHospitalId) { this.sourceHospitalId = sourceHospitalId; }

        public Long getTargetHospitalId() { return targetHospitalId; }
        public void setTargetHospitalId(Long targetHospitalId) { this.targetHospitalId = targetHospitalId; }
    }

    /**
     * POST /api/transit/dispatch
     * Creates an active transit mission and sets organ status to IN_TRANSIT.
     */
    @PostMapping("/dispatch")
    public ResponseEntity<TransitMission> dispatch(@RequestBody DispatchRequest request) {
        TransitMission mission = transitService.dispatch(
                request.getOrganId(),
                request.getPatientId(),
                request.getSourceHospitalId(),
                request.getTargetHospitalId()
        );
        return ResponseEntity.ok(mission);
    }

    /**
     * GET /api/transit/active
     * Returns currently active transit mission or HTTP 204 No Content if on standby.
     */
    @GetMapping("/active")
    public ResponseEntity<TransitMission> getActiveMission() {
        TransitMission active = transitService.getActiveMission();
        if (active == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(active);
    }

    /**
     * POST /api/transit/complete
     * Updates Organ to DELIVERED, Patient to TRANSPLANTED, and clears active mission.
     */
    @PostMapping("/complete")
    public ResponseEntity<Map<String, Object>> complete() {
        boolean completed = transitService.completeMission();
        return ResponseEntity.ok(Map.of(
                "success", completed,
                "status", "STANDBY",
                "message", completed ? "Mission completed successfully" : "No active mission to complete"
        ));
    }

    // ── Telemetry ──────────────────────────────────────────────────────────────

    public static class TelemetryRequest {
        private Double temperature;
        private Boolean sealIntact;

        public Double getTemperature() { return temperature; }
        public void setTemperature(Double temperature) { this.temperature = temperature; }

        public Boolean getSealIntact() { return sealIntact; }
        public void setSealIntact(Boolean sealIntact) { this.sealIntact = sealIntact; }
    }

    /**
     * POST /api/transit/telemetry
     * Accepts IoT payload { "temperature": 4.5, "sealIntact": true } and updates
     * the active mission's live sensor readings.
     */
    @PostMapping("/telemetry")
    public ResponseEntity<Map<String, Object>> updateTelemetry(@RequestBody TelemetryRequest request) {
        transitService.updateTelemetry(request.getTemperature(), request.getSealIntact());
        return ResponseEntity.ok(Map.of(
                "status", "ok",
                "temperature", request.getTemperature() != null ? request.getTemperature() : "unchanged",
                "sealIntact",  request.getSealIntact()  != null ? request.getSealIntact()  : "unchanged"
        ));
    }

    // ── Dynamic Chokepoint ────────────────────────────────────────────────────

    /**
     * POST /api/transit/chokepoint
     *
     * Injects a simulated traffic chokepoint on the active mission route:
     * 1. Identifies the mid-path node.
     * 2. Applies 100× time penalty to every edge touching that node in the graph.
     * 3. Re-runs Dijkstra — the algorithm naturally avoids the penalised node.
     * 4. Patches mission.route, mission.distance and mission.eta in-place.
     *
     * The next GET /api/transit/active poll (every 3 s) automatically delivers
     * the new route to the Driver Dashboard.
     */
    @PostMapping("/chokepoint")
    public ResponseEntity<Map<String, Object>> injectChokepoint() {
        TransitMission before = transitService.getActiveMission();
        if (before == null) {
            return ResponseEntity.status(409).body(Map.of(
                    "status", "error",
                    "message", "No active mission to apply chokepoint to"
            ));
        }

        String oldDistance = before.getDistance();
        String oldEta      = before.getEta();

        Long blockedNode = transitService.injectChokepoint();

        if (blockedNode == null) {
            return ResponseEntity.status(409).body(Map.of(
                    "status", "error",
                    "message", "Route path too short for a mid-node chokepoint (need ≥ 3 hops)"
            ));
        }

        TransitMission after = transitService.getActiveMission();
        return ResponseEntity.ok(Map.of(
                "status",       "rerouted",
                "blockedNode",  blockedNode,
                "oldDistance",  oldDistance,
                "newDistance",  after.getDistance(),
                "oldEta",       oldEta,
                "newEta",       after.getEta(),
                "newPath",      after.getRoute().getPath()
        ));
    }
}

