package com.lifegraph.model;

public enum OrganType {
    HEART,
    KIDNEY,
    LIVER,
    LUNG,
    PANCREAS;

    /** Default ischemic window in hours for each organ type */
    public int defaultIschemicWindowHours() {
        return switch (this) {
            case HEART  -> 4;
            case LUNG   -> 4;
            case LIVER  -> 6;
            case PANCREAS -> 12;
            case KIDNEY -> 24;
        };
    }
}
