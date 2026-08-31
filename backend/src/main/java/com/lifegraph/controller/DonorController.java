package com.lifegraph.controller;

import com.lifegraph.model.Donor;
import com.lifegraph.repository.DonorRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/donors")
@CrossOrigin(origins = "http://localhost:5173")
public class DonorController {

    private final DonorRepository donorRepo;

    public DonorController(DonorRepository donorRepo) {
        this.donorRepo = donorRepo;
    }

    /** GET /api/donors — list all registered donors */
    @GetMapping
    public List<Donor> listAll() {
        return donorRepo.findAll();
    }

    /** GET /api/donors/{id} — single donor */
    @GetMapping("/{id}")
    public ResponseEntity<Donor> getById(@PathVariable Long id) {
        return donorRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * POST /api/donors — register a new donor.
     *
     * <p>Expected JSON body:
     * <pre>
     * {
     *   "name":       "Rahul Sharma",
     *   "age":        34,
     *   "bloodType":  "O+",
     *   "hlaType":    "A2,A24,B7,B44,DR4,DR15",
     *   "hospitalId": 1
     * }
     * </pre>
     */
    @PostMapping
    public ResponseEntity<Donor> register(@RequestBody Donor donor) {
        Donor saved = donorRepo.save(donor);
        return ResponseEntity.status(201).body(saved);
    }
}
