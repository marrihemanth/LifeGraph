package com.lifegraph.controller;

import com.lifegraph.model.MatchResult;
import com.lifegraph.model.Organ;
import com.lifegraph.model.OrganStatus;
import com.lifegraph.service.MatchService;
import com.lifegraph.service.OrganService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/organs")
public class OrganController {

    private final OrganService organService;
    private final MatchService matchService;

    public OrganController(OrganService organService, MatchService matchService) {
        this.organService = organService;
        this.matchService = matchService;
    }

    /** GET /api/organs — list all organs */
    @GetMapping
    public List<Organ> listAll() {
        return organService.findAll();
    }

    /** GET /api/organs/available — available organs only */
    @GetMapping("/available")
    public List<Organ> listAvailable() {
        return organService.findAvailable();
    }

    /** GET /api/organs/{id} — single organ */
    @GetMapping("/{id}")
    public ResponseEntity<Organ> getById(@PathVariable Long id) {
        return ResponseEntity.ok(organService.findById(id));
    }

    /** POST /api/organs — register a harvested organ */
    @PostMapping
    public ResponseEntity<Organ> register(@RequestBody Organ organ) {
        return ResponseEntity.ok(organService.register(organ));
    }

    /** GET /api/organs/{id}/matches — ranked patient matches for an organ */
    @GetMapping("/{id}/matches")
    public ResponseEntity<List<MatchResult>> matches(@PathVariable Long id) {
        return ResponseEntity.ok(matchService.getMatches(id));
    }

    /** PATCH /api/organs/{id}/status?status=IN_TRANSIT — update organ status */
    @PatchMapping("/{id}/status")
    public ResponseEntity<Organ> updateStatus(@PathVariable Long id,
                                              @RequestParam OrganStatus status) {
        return ResponseEntity.ok(organService.updateStatus(id, status));
    }
}
