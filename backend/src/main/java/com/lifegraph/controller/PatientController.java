package com.lifegraph.controller;

import com.lifegraph.model.Patient;
import com.lifegraph.repository.PatientRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientRepository patientRepository;

    public PatientController(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    /** GET /api/patients — list all patients */
    @GetMapping
    public List<Patient> listAll() {
        return patientRepository.findAll();
    }
}
