package com.lifegraph.service;

import com.lifegraph.graph.DijkstraSolver;
import com.lifegraph.model.Organ;
import com.lifegraph.model.TransitRoute;
import com.lifegraph.repository.HospitalRepository;
import org.springframework.stereotype.Service;

@Service
public class RouteService {

    private final DijkstraSolver dijkstra;
    private final HospitalRepository hospitalRepo;

    public RouteService(DijkstraSolver dijkstra, HospitalRepository hospitalRepo) {
        this.dijkstra = dijkstra;
        this.hospitalRepo = hospitalRepo;
    }

    /**
     * Compute the fastest route between two hospitals.
     *
     * @param fromId                source hospital ID
     * @param toId                  destination hospital ID
     * @param ischemicWindowMinutes max tolerated transit time (derived from organ)
     */
    public TransitRoute computeRoute(Long fromId, Long toId, long ischemicWindowMinutes) {
        validateHospital(fromId);
        validateHospital(toId);
        return dijkstra.findShortestPath(fromId, toId, ischemicWindowMinutes);
    }

    /**
     * Convenience overload: compute route for a specific organ (uses its remaining window).
     */
    public TransitRoute computeRoute(Long fromId, Long toId, Organ organ) {
        return computeRoute(fromId, toId, organ.remainingWindowMinutes());
    }

    private void validateHospital(Long id) {
        hospitalRepo.findById(id).orElseThrow(
                () -> new IllegalArgumentException("Hospital not found: " + id));
    }
}
