package com.lifegraph.graph;

import org.springframework.stereotype.Component;

import java.util.*;

/**
 * In-memory, directed weighted graph of Hyderabad hospitals.
 *
 * <p>Edges are bidirectional and weighted by travel time (minutes)
 * and physical distance (km). Populated at startup by {@code GraphConfig}.
 *
 * <p>Internally uses an adjacency list:
 * <pre>Map&lt;Long hospitalId, List&lt;Edge&gt;&gt;</pre>
 */
@Component
public class HospitalGraph {

    // ── Edge record ───────────────────────────────────────────────────────────

    public record Edge(Long toId, double distanceKm, double timeMinutes) {}

    // ── Adjacency list ────────────────────────────────────────────────────────

    private final Map<Long, List<Edge>> adjacency = new HashMap<>();

    // ── Graph mutation ────────────────────────────────────────────────────────

    /** Add a directed edge from {@code fromId} → {@code toId}. */
    public void addDirectedEdge(Long fromId, Long toId, double distanceKm, double timeMinutes) {
        adjacency.computeIfAbsent(fromId, k -> new ArrayList<>())
                 .add(new Edge(toId, distanceKm, timeMinutes));
    }

    /**
     * Add a bidirectional edge between two hospitals.
     * Both directions share the same distance and time weights.
     */
    public void addEdge(Long idA, Long idB, double distanceKm, double timeMinutes) {
        addDirectedEdge(idA, idB, distanceKm, timeMinutes);
        addDirectedEdge(idB, idA, distanceKm, timeMinutes);
    }

    /** Register a hospital node (even with no edges yet). */
    public void addNode(Long hospitalId) {
        adjacency.putIfAbsent(hospitalId, new ArrayList<>());
    }

    // ── Graph query ───────────────────────────────────────────────────────────

    public List<Edge> getNeighbors(Long hospitalId) {
        return adjacency.getOrDefault(hospitalId, Collections.emptyList());
    }

    public Set<Long> getAllNodeIds() {
        return Collections.unmodifiableSet(adjacency.keySet());
    }

    public boolean hasNode(Long hospitalId) {
        return adjacency.containsKey(hospitalId);
    }
}
