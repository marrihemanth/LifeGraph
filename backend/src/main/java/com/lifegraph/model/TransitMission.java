package com.lifegraph.model;

import java.time.LocalDateTime;

public class TransitMission {

    private String id;
    private String status; // "STANDBY", "DISPATCHED", "IN_TRANSIT", "COMPLETED"
    private Long organId;
    private Long patientId;
    private Long sourceHospitalId;
    private Long targetHospitalId;
    private String origin;
    private Double originLat;
    private Double originLng;
    private String destination;
    private Double destinationLat;
    private Double destinationLng;
    private String distance;
    private String eta;
    private String organType;
    private TransitRoute route;
    private LocalDateTime dispatchedAt;
    private Double containerTemperature = 3.0;
    private boolean sealIntact = true;
    private String recipientName;
    private String recipientAbhaId;

    public TransitMission() {}

    public TransitMission(String id, String status, Long organId, Long patientId,
                          Long sourceHospitalId, Long targetHospitalId,
                          String origin, Double originLat, Double originLng,
                          String destination, Double destinationLat, Double destinationLng,
                          String distance, String eta, String organType,
                          TransitRoute route) {
        this.id = id;
        this.status = status;
        this.organId = organId;
        this.patientId = patientId;
        this.sourceHospitalId = sourceHospitalId;
        this.targetHospitalId = targetHospitalId;
        this.origin = origin;
        this.originLat = originLat;
        this.originLng = originLng;
        this.destination = destination;
        this.destinationLat = destinationLat;
        this.destinationLng = destinationLng;
        this.distance = distance;
        this.eta = eta;
        this.organType = organType;
        this.route = route;
        this.dispatchedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Long getOrganId() { return organId; }
    public void setOrganId(Long organId) { this.organId = organId; }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public Long getSourceHospitalId() { return sourceHospitalId; }
    public void setSourceHospitalId(Long sourceHospitalId) { this.sourceHospitalId = sourceHospitalId; }

    public Long getTargetHospitalId() { return targetHospitalId; }
    public void setTargetHospitalId(Long targetHospitalId) { this.targetHospitalId = targetHospitalId; }

    public String getOrigin() { return origin; }
    public void setOrigin(String origin) { this.origin = origin; }

    public Double getOriginLat() { return originLat; }
    public void setOriginLat(Double originLat) { this.originLat = originLat; }

    public Double getOriginLng() { return originLng; }
    public void setOriginLng(Double originLng) { this.originLng = originLng; }

    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }

    public Double getDestinationLat() { return destinationLat; }
    public void setDestinationLat(Double destinationLat) { this.destinationLat = destinationLat; }

    public Double getDestinationLng() { return destinationLng; }
    public void setDestinationLng(Double destinationLng) { this.destinationLng = destinationLng; }

    public String getDistance() { return distance; }
    public void setDistance(String distance) { this.distance = distance; }

    public String getEta() { return eta; }
    public void setEta(String eta) { this.eta = eta; }

    public String getOrganType() { return organType; }
    public void setOrganType(String organType) { this.organType = organType; }

    public TransitRoute getRoute() { return route; }
    public void setRoute(TransitRoute route) { this.route = route; }

    public LocalDateTime getDispatchedAt() { return dispatchedAt; }
    public void setDispatchedAt(LocalDateTime dispatchedAt) { this.dispatchedAt = dispatchedAt; }

    public Double getContainerTemperature() { return containerTemperature; }
    public void setContainerTemperature(Double containerTemperature) { this.containerTemperature = containerTemperature; }

    public boolean isSealIntact() { return sealIntact; }
    public void setSealIntact(boolean sealIntact) { this.sealIntact = sealIntact; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getRecipientAbhaId() { return recipientAbhaId; }
    public void setRecipientAbhaId(String recipientAbhaId) { this.recipientAbhaId = recipientAbhaId; }
}
