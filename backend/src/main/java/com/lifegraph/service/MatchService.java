package com.lifegraph.service;

import com.lifegraph.matching.MatchingEngine;
import com.lifegraph.model.*;
import com.lifegraph.repository.OrganRepository;
import com.lifegraph.repository.PatientRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MatchService {

    private final MatchingEngine    engine;
    private final OrganRepository   organRepo;
    private final PatientRepository patientRepo;

    public MatchService(MatchingEngine engine, OrganRepository organRepo,
                        PatientRepository patientRepo) {
        this.engine      = engine;
        this.organRepo   = organRepo;
        this.patientRepo = patientRepo;
    }

    /** Return ranked match list for the given organ (read-only). */
    public List<MatchResult> getMatches(Long organId) {
        Organ organ = organRepo.findById(organId)
                .orElseThrow(() -> new IllegalArgumentException("Organ not found: " + organId));
        List<MatchResult> results = engine.rankMatches(organ);

        // ── ABDM enrichment: attach patient name + ABHA ID to each result ──
        results.forEach(r -> {
            patientRepo.findById(r.getPatientId()).ifPresent(p -> {
                r.setPatientName(p.getName());
                r.setAbhaId(p.getAbhaId());
            });
        });

        return results;
    }

    /**
     * Confirm a match: mark the organ as MATCHED and the patient as MATCHED.
     *
     * @return the confirmed {@link MatchResult}
     */
    public MatchResult confirmMatch(Long organId, Long patientId) {
        Organ organ = organRepo.findById(organId)
                .orElseThrow(() -> new IllegalArgumentException("Organ not found: " + organId));
        Patient patient = patientRepo.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found: " + patientId));

        // Calculate expected match result BEFORE changing status (must still be WAITING)
        MatchResult confirmedResult = engine.rankMatches(organ).stream()
                .filter(r -> r.getPatientId().equals(patientId))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Match confirmation failed (patient not available for organ)"));

        organ.setStatus(OrganStatus.MATCHED);
        patient.setStatus(PatientStatus.MATCHED);

        organRepo.save(organ);
        patientRepo.save(patient);

        return confirmedResult;
    }
}
