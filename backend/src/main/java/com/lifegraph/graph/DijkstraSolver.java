package com.lifegraph.graph;

import com.lifegraph.model.TransitRoute;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Dijkstra's shortest-path algorithm over the {@link HospitalGraph}.
 *
 * <p>Uses a {@code PriorityQueue<GraphNode>} as a min-heap on travel cost
 * (minutes). Returns a {@link TransitRoute} with the reconstructed path,
 * total distance, estimated time, and ischemic feasibility flag.
 *
 * <p>Time complexity: O((V + E) log V)
 */
@Component
public class DijkstraSolver {

    private final HospitalGraph graph;

    public DijkstraSolver(HospitalGraph graph) {
        this.graph = graph;
    }

    /**
     * Find the fastest route between two hospitals.
     *
     * @param sourceId              origin hospital ID
     * @param targetId              destination hospital ID
     * @param ischemicWindowMinutes maximum allowed transit time; used to set {@code feasible}
     * @return a {@link TransitRoute} (path may be empty if no route found)
     */
    public TransitRoute findShortestPath(Long sourceId, Long targetId, long ischemicWindowMinutes) {

        // ── Dijkstra init ─────────────────────────────────────────────────────
        PriorityQueue<GraphNode> minHeap = new PriorityQueue<>();
        Map<Long, Double> dist = new HashMap<>();   // hospitalId → min cost (minutes)
        Map<Long, Double> distKm = new HashMap<>(); // hospitalId → cumulative km
        Map<Long, Long>   prev = new HashMap<>();   // hospitalId → predecessor

        // Seed all nodes with infinity
        for (Long id : graph.getAllNodeIds()) {
            dist.put(id, Double.MAX_VALUE);
            distKm.put(id, 0.0);
        }
        dist.put(sourceId, 0.0);
        minHeap.offer(new GraphNode(sourceId, 0.0, 0.0, 0.0));

        // ── Relaxation loop ───────────────────────────────────────────────────
        while (!minHeap.isEmpty()) {
            GraphNode curr = minHeap.poll();
            Long currId = curr.getHospitalId();

            // Skip stale queue entries
            if (curr.getCost() > dist.getOrDefault(currId, Double.MAX_VALUE)) continue;

            // Early exit when destination popped from queue
            if (currId.equals(targetId)) break;

            for (HospitalGraph.Edge edge : graph.getNeighbors(currId)) {
                double newCost = dist.get(currId) + edge.timeMinutes();

                if (newCost < dist.getOrDefault(edge.toId(), Double.MAX_VALUE)) {
                    dist.put(edge.toId(), newCost);
                    distKm.put(edge.toId(), distKm.get(currId) + edge.distanceKm());
                    prev.put(edge.toId(), currId);
                    minHeap.offer(new GraphNode(edge.toId(), edge.distanceKm(),
                                               edge.timeMinutes(), newCost));
                }
            }
        }

        // ── Path reconstruction ───────────────────────────────────────────────
        List<Long> path = reconstructPath(prev, sourceId, targetId);
        double totalMinutes = dist.getOrDefault(targetId, Double.MAX_VALUE);
        double totalKm      = distKm.getOrDefault(targetId, 0.0);
        boolean feasible    = totalMinutes <= ischemicWindowMinutes && !path.isEmpty();

        // Recommend helicopter for long routes (> 30 min by road)
        String transportMode = totalMinutes > 30 ? "HELICOPTER" : "AMBULANCE";

        return new TransitRoute(sourceId, targetId, path, totalKm, totalMinutes,
                                feasible, transportMode);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private List<Long> reconstructPath(Map<Long, Long> prev, Long source, Long target) {
        LinkedList<Long> path = new LinkedList<>();
        Long cursor = target;

        while (cursor != null) {
            path.addFirst(cursor);
            if (cursor.equals(source)) break;
            cursor = prev.get(cursor);

            // Guard: disconnected graph
            if (cursor == null && !path.getFirst().equals(source)) {
                return Collections.emptyList();
            }
        }

        if (path.isEmpty() || !path.getFirst().equals(source)) {
            return Collections.emptyList();
        }
        return new ArrayList<>(path);
    }
}
