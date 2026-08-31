package com.lifegraph.controller;

import com.lifegraph.graph.HospitalGraph;
import com.lifegraph.model.Organ;
import com.lifegraph.repository.PatientRepository;
import com.lifegraph.service.OrganService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final OrganService organService;
    private final PatientRepository patientRepo;
    private final HospitalGraph hospitalGraph;

    public DashboardController(OrganService organService,
                               PatientRepository patientRepo,
                               HospitalGraph hospitalGraph) {
        this.organService = organService;
        this.patientRepo = patientRepo;
        this.hospitalGraph = hospitalGraph;
    }

    /**
     * GET /api/dashboard
     *
     * Returns aggregated live status for the frontend HUD:
     *   - activeOrgans        : all organs in AVAILABLE state
     *   - patientCount        : total patient records
     *   - hospitalGraphStatus : true when the in-memory graph has at least one node
     */
    @GetMapping
    public Map<String, Object> getDashboard() {
        List<Organ> activeOrgans = organService.findAvailable();
        int patientCount = (int) patientRepo.count();
        boolean hospitalGraphStatus = !hospitalGraph.getAllNodeIds().isEmpty();

        return Map.of(
            "activeOrgans",        activeOrgans,
            "patientCount",        patientCount,
            "hospitalGraphStatus", hospitalGraphStatus
        );
    }
}
