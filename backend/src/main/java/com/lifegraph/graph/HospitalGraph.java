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

    // ── Dynamic chokepoint injection ──────────────────────────────────────────

    /**
     * Simulates a severe traffic chokepoint at {@code blockedId} by
     * multiplying every edge that touches that node by {@code PENALTY_FACTOR}.
     *
     * <p>Two sets of edges are penalised:
     * <ol>
     *   <li>All outbound edges <em>from</em> {@code blockedId}.</li>
     *   <li>All inbound edges <em>to</em> {@code blockedId} (found by scanning all neighbour lists).</li>
     * </ol>
     *
     * @param blockedId    hospital node to block
     * @param penaltyFactor multiplier applied to {@code timeMinutes} (e.g. 100.0)
     */
    public synchronized void penalizeNode(Long blockedId, double penaltyFactor) {
        // 1. Penalise outbound edges leaving the blocked node
        List<Edge> outbound = adjacency.get(blockedId);
        if (outbound != null) {
            adjacency.put(blockedId, outbound.stream()
                    .map(e -> new Edge(e.toId(), e.distanceKm(), e.timeMinutes() * penaltyFactor))
                    .collect(java.util.stream.Collectors.toCollection(ArrayList::new)));
        }

        // 2. Penalise inbound edges from every other node that leads to blockedId
        for (Map.Entry<Long, List<Edge>> entry : adjacency.entrySet()) {
            if (entry.getKey().equals(blockedId)) continue;
            List<Edge> updated = entry.getValue().stream()
                    .map(e -> e.toId().equals(blockedId)
                            ? new Edge(e.toId(), e.distanceKm(), e.timeMinutes() * penaltyFactor)
                            : e)
                    .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
            entry.setValue(updated);
        }
    }
}
