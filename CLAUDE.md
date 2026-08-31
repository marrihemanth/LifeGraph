# LifeGraph — Algorithmic Organ Transit Optimizer

> Hackathon build plan · 15-hour sprint · Target: Hyderabad hospital network

---

## 1. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Backend** | Java 21 (Spring Boot 3) | REST API, DSA engine |
| **Routing Algorithm** | Dijkstra + `PriorityQueue<Node>` | Min-cost/min-time hospital graph |
| **Matching Algorithm** | Weighted Bipartite Graph (greedy) | Donor ↔ Patient compatibility scoring |
| **Database** | H2 (in-memory, hackathon) | Hospital, donor, patient, organ records |
| **Frontend** | React 18 + Vite | Dashboard UI |
| **Styling** | Tailwind CSS | Utility-first, rapid development |
| **UI Generation** | Google Stitch → stitch-mcp proxy | Screen scaffolding |
| **API Communication** | REST / Axios | Frontend ↔ Backend |
| **Build Tool (BE)** | Maven | Java dependency management |
| **Build Tool (FE)** | npm / Vite | React bundling |

---

## 2. Proposed Folder Structure

```
MyAgentProject/
├── CLAUDE.md                        ← this file
│
├── backend/                         ← Java Spring Boot
│   ├── pom.xml
│   └── src/main/java/com/lifegraph/
│       ├── LifeGraphApplication.java
│       │
│       ├── model/                   ← Core data models (POJOs / JPA entities)
│       │   ├── Hospital.java
│       │   ├── Organ.java
│       │   ├── Donor.java
│       │   ├── Patient.java
│       │   ├── TransitRoute.java
│       │   └── MatchResult.java
│       │
│       ├── graph/                   ← DSA layer
│       │   ├── HospitalGraph.java   ← Adjacency-list graph of hospitals
│       │   ├── DijkstraSolver.java  ← Priority-queue Dijkstra implementation
│       │   └── GraphNode.java       ← Comparable node for PriorityQueue
│       │
│       ├── matching/                ← Organ ↔ Patient matching
│       │   ├── CompatibilityScorer.java
│       │   └── MatchingEngine.java  ← Greedy bipartite matching
│       │
│       ├── service/
│       │   ├── OrganService.java
│       │   ├── RouteService.java
│       │   └── MatchService.java
│       │
│       ├── controller/
│       │   ├── OrganController.java
│       │   ├── RouteController.java
│       │   └── MatchController.java
│       │
│       ├── repository/
│       │   ├── HospitalRepository.java
│       │   ├── OrganRepository.java
│       │   ├── DonorRepository.java
│       │   └── PatientRepository.java
│       │
│       └── config/
│           ├── GraphConfig.java     ← Seeds Hyderabad hospital graph on startup
│           └── CorsConfig.java
│
└── frontend/                        ← React + Tailwind
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/
        │   └── lifegraph.js         ← Axios API client
        ├── components/
        │   ├── MapView.jsx          ← Hospital graph / route visualization
        │   ├── OrganCard.jsx        ← Organ status + ischemic countdown
        │   ├── PatientList.jsx      ← Ranked matched patients
        │   ├── RoutePanel.jsx       ← Dijkstra result display
        │   └── StatusBadge.jsx      ← CRITICAL / STABLE / IN-TRANSIT
        └── pages/
            ├── Dashboard.jsx        ← Main view
            ├── NewDonor.jsx         ← Register donor + organ
            └── MatchResult.jsx      ← Match + route output
```

---

## 3. Core Data Models

### 3.1 `Hospital`
```java
@Entity
public class Hospital {
    Long id;
    String name;
    String address;
    double latitude;
    double longitude;
    List<String> supportedOrganTypes;  // e.g. ["HEART","KIDNEY","LIVER"]
}
```

### 3.2 `Organ`
```java
@Entity
public class Organ {
    Long id;
    OrganType type;          // Enum: HEART, KIDNEY, LIVER, LUNG, PANCREAS
    String bloodType;        // A+, O-, etc.
    LocalDateTime harvestTime;
    int ischemicWindowHours; // 4 for heart, 6 for liver, 24 for kidney
    OrganStatus status;      // AVAILABLE, MATCHED, IN_TRANSIT, TRANSPLANTED
    Long donorId;
    Long sourceHospitalId;
}
```

### 3.3 `Donor`
```java
@Entity
public class Donor {
    Long id;
    String name;
    int age;
    String bloodType;
    String hlaType;          // HLA tissue typing string
    Long hospitalId;
    List<Long> organIds;
}
```

### 3.4 `Patient`
```java
@Entity
public class Patient {
    Long id;
    String name;
    int age;
    String bloodType;
    String hlaType;
    OrganType neededOrganType;
    int urgencyScore;        // 1–10; higher = prioritized in matching
    Long hospitalId;
    PatientStatus status;    // WAITING, MATCHED, IN_SURGERY
}
```

### 3.5 `GraphNode` (DSA — Dijkstra)
```java
public class GraphNode implements Comparable<GraphNode> {
    Long hospitalId;
    double distanceKm;
    double estimatedMinutes;
    double cost;             // weighted: time + traffic factor

    @Override
    public int compareTo(GraphNode other) {
        return Double.compare(this.cost, other.cost);
    }
}
```

### 3.6 `TransitRoute` (Dijkstra output)
```java
public class TransitRoute {
    Long fromHospitalId;
    Long toHospitalId;
    List<Long> path;          // ordered list of hospital IDs on shortest path
    double totalDistanceKm;
    double estimatedMinutes;
    boolean feasible;         // true if transit time < organ's ischemic window
    String transportMode;     // AMBULANCE | HELICOPTER
}
```

### 3.7 `MatchResult`
```java
public class MatchResult {
    Long organId;
    Long patientId;
    double compatibilityScore;   // 0.0 – 1.0
    TransitRoute route;
    boolean withinIschemicWindow;
    LocalDateTime matchedAt;
}
```

---

## 4. Algorithm Overview

### Dijkstra — `DijkstraSolver.java`
```
Input : HospitalGraph (adjacency list with edge weights = travel time in minutes)
        sourceHospitalId, targetHospitalId

Data Structures:
  - PriorityQueue<GraphNode> minHeap  (min-cost extraction)
  - Map<Long, Double> dist            (shortest known cost per hospital)
  - Map<Long, Long>   prev            (predecessor map for path reconstruction)

Output: TransitRoute { path, totalDistanceKm, estimatedMinutes, feasible }
```

### Compatibility Scoring — `CompatibilityScorer.java`
```
score = w1 * bloodTypeMatch(donor, patient)           // 0 or 1
      + w2 * hlaScore(donor.hlaType, patient.hlaType) // 0.0–1.0
      + w3 * urgencyNormalized(patient.urgencyScore)  // 0.0–1.0

Weights (tunable): w1=0.5, w2=0.3, w3=0.2
```

---

## 5. Key REST Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/organs` | Register a harvested organ |
| `GET` | `/api/organs/{id}/matches` | Get ranked patient matches |
| `GET` | `/api/route?from={h1}&to={h2}` | Run Dijkstra between hospitals |
| `POST` | `/api/match/confirm` | Confirm organ–patient match |
| `GET` | `/api/hospitals` | List all Hyderabad network hospitals |
| `GET` | `/api/dashboard` | Aggregated live status for frontend |

---

## 6. Hyderabad Hospital Seed Graph (sample edges)

| From | To | Distance (km) | Time (min) |
|---|---|---|---|
| NIMS | Yashoda Secunderabad | 12.4 | 22 |
| Apollo Jubilee Hills | KIMS Kondapur | 8.1 | 18 |
| CARE Banjara Hills | Gandhi Hospital | 9.7 | 25 |
| Yashoda Somajiguda | AIG Gachibowli | 11.2 | 20 |
| Gandhi Hospital | NIMS | 3.2 | 8 |

> Edges are bidirectional. Weights are seeded in `GraphConfig.java` at startup.

---

## 7. Sprint Breakdown (15 hours)

| Hour | Task |
|---|---|
| 0–2 | Backend scaffold: Spring Boot, entities, H2, seed data |
| 2–5 | DSA core: `HospitalGraph`, `DijkstraSolver`, `CompatibilityScorer` |
| 5–7 | Services + REST controllers + unit tests |
| 7–9 | Frontend: Vite + Tailwind setup, API client, routing |
| 9–12 | Dashboard, MapView, OrganCard, PatientList, RoutePanel |
| 12–14 | Integration: wire frontend to backend, end-to-end flow |
| 14–15 | Polish, demo script, README |
