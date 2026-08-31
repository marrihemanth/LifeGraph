package com.lifegraph.controller;

import com.lifegraph.model.Hospital;
import com.lifegraph.repository.HospitalRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/hospitals")
public class HospitalController {

    private final HospitalRepository hospitalRepository;

    public HospitalController(HospitalRepository hospitalRepository) {
        this.hospitalRepository = hospitalRepository;
    }

    /** GET /api/hospitals — list all hospitals in the network */
    @GetMapping
    public List<Hospital> listAll() {
        return hospitalRepository.findAll();
    }

    /** GET /api/hospitals/{id} — get a single hospital by ID */
    @GetMapping("/{id}")
    public ResponseEntity<Hospital> getById(@PathVariable Long id) {
        return hospitalRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
