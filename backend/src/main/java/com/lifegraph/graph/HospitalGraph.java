package com.lifegraph.graph;

import org.springframework.stereotype.Component;

import java.util.*;

/**
 * In-memory, directed weighted graph of Hyderabad hospitals.
 *
 * <p>Edges are bidirectional and weighted by travel time (minutes)
 * and physical distance (km). Populated at startup by {@code GraphConfig}.
 *
 * <p>Internally uses two adjacency maps:
 * <ul>
 *   <li>{@code adjacency} — the live graph used by Dijkstra (may carry chokepoint penalties).</li>
 *   <li>{@code baseline}  — an immutable snapshot of the original weights captured at
 *       {@code addEdge} time, used to restore the graph after a mission completes.</li>
 * </ul>
 *
 * <h3>Chokepoint lifecycle</h3>
 * <pre>
 *   dispatch()        → graph is clean (baseline == live)
 *   injectChokepoint() → penalizeNode() mutates live graph only
 *   completeMission() → restoreOriginalWeights() resets live ← baseline
 *   next dispatch()   → clean graph again
 * </pre>
 */
@Component
public class HospitalGraph {

    // ── Edge record ───────────────────────────────────────────────────────────

    public record Edge(Long toId, double distanceKm, double timeMinutes) {}

    // ── Adjacency lists ───────────────────────────────────────────────────────

    /** Live graph — used by Dijkstra; may have chokepoint penalties applied. */
    private final Map<Long, List<Edge>> adjacency = new HashMap<>();

    /**
     * Baseline snapshot — immutable original weights captured at {@code addEdge} time.
     * Never written to after startup; used exclusively by {@link #restoreOriginalWeights()}.
     */
    private final Map<Long, List<Edge>> baseline = new HashMap<>();

    // ── Graph construction ────────────────────────────────────────────────────

    /**
     * Add a directed edge from {@code fromId} → {@code toId}.
     * Also records the edge in the baseline snapshot.
     */
    public synchronized void addDirectedEdge(Long fromId, Long toId,
                                             double distanceKm, double timeMinutes) {
        Edge edge = new Edge(toId, distanceKm, timeMinutes);

        adjacency.computeIfAbsent(fromId, k -> new ArrayList<>()).add(edge);
        baseline .computeIfAbsent(fromId, k -> new ArrayList<>()).add(edge);  // snapshot
    }

    /**
     * Add a bidirectional edge between two hospitals.
     * Both directions share the same distance and time weights.
     */
    public synchronized void addEdge(Long idA, Long idB,
                                     double distanceKm, double timeMinutes) {
        addDirectedEdge(idA, idB, distanceKm, timeMinutes);
        addDirectedEdge(idB, idA, distanceKm, timeMinutes);
    }

    /** Register a hospital node (even with no edges yet). */
    public void addNode(Long hospitalId) {
        adjacency.putIfAbsent(hospitalId, new ArrayList<>());
        baseline .putIfAbsent(hospitalId, new ArrayList<>());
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
     * multiplying every edge that touches that node by {@code penaltyFactor}.
     *
     * <p><strong>Only the live {@code adjacency} map is mutated.</strong>
     * The {@code baseline} snapshot is left untouched so that
     * {@link #restoreOriginalWeights()} can always undo this operation.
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

    // ── Graph restoration ─────────────────────────────────────────────────────

    /**
     * Restores all edge weights to their original baseline values.
     *
     * <p>This is called automatically by
     * {@link com.lifegraph.service.TransitService#completeMission()} at the end of
     * every mission so that chokepoint penalties do not bleed into subsequent dispatches.
     *
     * <p>The restoration is a full copy of the baseline edge lists into the live
     * adjacency map — O(E) where E is the total number of directed edges.
     */
    public synchronized void restoreOriginalWeights() {
        adjacency.clear();
        for (Map.Entry<Long, List<Edge>> entry : baseline.entrySet()) {
            // Defensive copy — keeps baseline immutable even if caller mutates the result
            adjacency.put(entry.getKey(), new ArrayList<>(entry.getValue()));
        }
    }
}
