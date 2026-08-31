package com.lifegraph.controller;

import com.lifegraph.model.MatchResult;
import com.lifegraph.service.MatchService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/match")
public class MatchController {

    private final MatchService matchService;

    public MatchController(MatchService matchService) {
        this.matchService = matchService;
    }

    /** GET /api/match/{organId} — ranked candidates for an organ */
    @GetMapping("/{organId}")
    public ResponseEntity<List<MatchResult>> matches(@PathVariable Long organId) {
        return ResponseEntity.ok(matchService.getMatches(organId));
    }

    /**
     * POST /api/match/confirm
     * Body: { "organId": 1, "patientId": 3 }
     */
    @PostMapping("/confirm")
    public ResponseEntity<MatchResult> confirm(@RequestBody Map<String, Long> body) {
        Long organId   = body.get("organId");
        Long patientId = body.get("patientId");
        return ResponseEntity.ok(matchService.confirmMatch(organId, patientId));
    }
}
