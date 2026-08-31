package com.lifegraph.service;

import com.lifegraph.model.*;
import com.lifegraph.repository.OrganRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrganService {

    private final OrganRepository organRepo;

    public OrganService(OrganRepository organRepo) {
        this.organRepo = organRepo;
    }

    public List<Organ> findAll() {
        return organRepo.findAll();
    }

    public Organ findById(Long id) {
        return organRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Organ not found: " + id));
    }

    public List<Organ> findAvailable() {
        return organRepo.findByStatus(OrganStatus.AVAILABLE);
    }

    /**
     * Register a newly harvested organ.
     * Harvest time defaults to now; ischemic window is set by organ type.
     */
    public Organ register(Organ organ) {
        if (organ.getHarvestTime() == null) {
            organ.setHarvestTime(LocalDateTime.now());
        }
        if (organ.getIschemicWindowHours() == 0) {
            organ.setIschemicWindowHours(organ.getType().defaultIschemicWindowHours());
        }
        organ.setStatus(OrganStatus.AVAILABLE);
        return organRepo.save(organ);
    }

    public Organ updateStatus(Long id, OrganStatus status) {
        Organ organ = findById(id);
        organ.setStatus(status);
        return organRepo.save(organ);
    }
}
