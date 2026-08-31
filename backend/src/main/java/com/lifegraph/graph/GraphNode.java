package com.lifegraph.graph;

/**
 * A node in Dijkstra's priority queue.
 *
 * The natural ordering is by {@code cost} (ascending), making
 * {@code PriorityQueue<GraphNode>} a min-heap keyed on transit time.
 */
public class GraphNode implements Comparable<GraphNode> {

    private final Long hospitalId;
    private final double distanceKm;
    private final double estimatedMinutes;

    /**
     * Composite cost used for ordering (typically = estimatedMinutes
     * but can incorporate traffic multipliers).
     */
    private final double cost;

    public GraphNode(Long hospitalId, double distanceKm, double estimatedMinutes, double cost) {
        this.hospitalId = hospitalId;
        this.distanceKm = distanceKm;
        this.estimatedMinutes = estimatedMinutes;
        this.cost = cost;
    }

    @Override
    public int compareTo(GraphNode other) {
        return Double.compare(this.cost, other.cost);
    }

    // ── Getters ───────────────────────────────────────────────────────────────

    public Long getHospitalId() { return hospitalId; }
    public double getDistanceKm() { return distanceKm; }
    public double getEstimatedMinutes() { return estimatedMinutes; }
    public double getCost() { return cost; }
}
