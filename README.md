# 🫀 LifeGraph — Dynamic Green Corridor & Organ Logistics Optimization System

<div align="center">

![Java](https://img.shields.io/badge/Java-17+-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)
![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-Enabled-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**An intelligent logistics and automated green corridor optimization platform designed to eliminate transport delays for organ transplants.**

[Features](#-features) · [Tech Stack](#-tech-stack) · [Workflow](#-system-workflow) · [Getting Started](#-getting-started) · [Project Structure](#-project-structure) · [API Reference](#-api-reference) · [Edge Handling](#-fault-tolerance--edge-handling)

</div>

---

## 📋 Overview

**LifeGraph** resolves critical time-to-transplant constraints by replacing manual, phone-call-driven green corridor setups with an automated, API-driven routing and traffic preemption platform. 

Vital transplant organs (such as hearts and lungs) have strict cold ischemic time windows (~4 hours). LifeGraph connects donor hospitals, transplant recipient centers, and municipal traffic authorities into a unified system that dynamically calculates optimal transit routes, preempts signals via Emergency Vehicle Preemption (EVP) standards, and maintains a tamper-evident audit trail aligned with organ transplant regulations.

---

## ✨ Features

### 🚦 Dynamic Green Corridor Engine
- Real-time road graph calculation using dynamic edge weights.
- Automatic route re-planning around traffic spikes to prevent transit delays.
- Visual step-by-step corridor tracking for dispatchers and transit drivers.

### 📡 Automated Signal Preemption (EVP)
- API integration with municipal traffic management systems.
- Automated corridor preemption adhering to standard Emergency Vehicle Preemption protocols.
- Elimination of manual police-to-signal phone coordination.

### 🧬 HLA Multi-Factor Organ Allocation
- Multi-locus HLA scoring engine for donor-recipient immunological compatibility.
- Clinically grounded, transparent, and fair recipient allocation scoring.
- Full compliance and alignment with national organ transplant protocols.

### 🛡️ Auditing, Privacy & Security
- 100% digital, tamper-evident audit logs tracing allocation decisions and transit milestones.
- Role-based access control (RBAC) and JWT authentication to protect confidential medical and donor data.
- Standardized data exchange designed to align with Ayushman Bharat Digital Mission (ABDM/ABHA) sandboxes.

---

## 🛠 Tech Stack

### Architecture & Frameworks
| Layer / Component | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, Tailwind CSS | Command dashboards for hospital dispatchers and traffic management centers |
| **Backend Framework** | Java 17+, Spring Boot 3.x | Scalable microservices handling routing, organ matching, and telemetry |
| **Security & Auth** | Spring Security, JWT | Role-based authorization for hospital staff, drivers, and administrators |
| **Database & Persistence** | PostgreSQL / Spring Data JPA | Relational storage for hospital nodes, allocation logs, and transit records |
| **Containerization** | Docker, Docker Compose | Containerized application setup for development and deployment environments |

### Algorithms & Standards
| Domain | Algorithm / Standard | Purpose |
|---|---|---|
| **Route Optimization** | Dijkstra / A* Search Algorithm | Shortest-path routing updated dynamically with live congestion data |
| **Organ Matching** | Multi-Locus HLA Scoring Engine | Clinical immunological compatibility calculation |
| **Traffic Integration** | Emergency Vehicle Preemption (EVP) | Signal clearing protocols across transit intersections |
| **Healthcare Compliance** | ABDM Sandbox & THOTA Compliant | Patient identity standards and legal compliance for organ distribution |

---

## 🔄 System Workflow

```
┌─────────────────┐       ┌──────────────────────┐       ┌─────────────────────┐
│  Donor Hospital │ ----> │  HLA Scoring Engine  │ ----> │ Recipient Selected  │
└─────────────────┘       └──────────────────────┘       └──────────┬──────────┘
                                                                    │
                                                                    ▼
┌─────────────────┐       ┌──────────────────────┐       ┌─────────────────────┐
│ Traffic Command │ <---- │ Signal Preemption    │ <---- │ Routing Engine      │
│ (Cleared Paths) │       │ (EVP Integration)    │       │ (Dijkstra / A*)     │
└────────┬────────┘       └──────────────────────┘       └──────────┬──────────┘
         │                                                          │
         └───────────────────────────┬──────────────────────────────┘
                                     ▼
                       ┌───────────────────────────┐
                       │   Live Green Corridor     │
                       │ (Real-time Telemetry/ETA) │
                       └─────────────┬─────────────┘
                                     ▼
                       ┌───────────────────────────┐
                       │  Operating Center Delivery│
                       │ & Immutable Digital Audit │
                       └───────────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites

- **Java 17** or higher
- **Node.js** (v18+) and **npm**
- **Docker Engine** & **Docker Compose**
- **Maven** (or the included Maven Wrapper)

### 1. Clone the Repository

```bash
git clone [https://github.com/your-username/lifegraph.git](https://github.com/your-username/lifegraph.git)
cd lifegraph
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
SERVER_PORT=8080
JWT_SECRET=your_jwt_secret_key_here
TRAFFIC_API_KEY=your_traffic_service_api_key
ABDM_CLIENT_ID=your_abdm_sandbox_client_id
ABDM_CLIENT_SECRET=your_abdm_sandbox_secret
```

### 3. Run with Docker Compose (Recommended)

To run the entire system (Frontend, Backend, and Database):

```bash
docker-compose up --build -d
```

- Frontend runs at: `http://localhost:3000`
- Backend runs at: `http://localhost:8080`
- API Documentation: `http://localhost:8080/swagger-ui.html`

### 4. Manual Local Setup

#### Backend Setup
```bash
cd backend
./mvnw clean install
./mvnw spring-boot:run
```

#### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 📁 Project Structure

```
lifegraph/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/lifegraph/
│       ├── LifeGraphApplication.java
│       ├── config/
│       │   ├── SecurityConfig.java
│       │   └── CorsConfig.java
│       ├── controller/
│       │   ├── AuthController.java
│       │   ├── CorridorController.java
│       │   ├── RoutingController.java
│       │   ├── AllocationController.java
│       │   └── AuditController.java
│       ├── service/
│       │   ├── AuthService.java
│       │   ├── RoutingService.java
│       │   ├── SignalPreemptionService.java
│       │   ├── HLAMatchingService.java
│       │   └── AuditService.java
│       ├── routing/
│       │   ├── Graph.java
│       │   ├── Node.java
│       │   ├── Edge.java
│       │   └── DijkstraRouter.java
│       ├── repository/
│       │   ├── UserRepository.java
│       │   ├── CorridorRepository.java
│       │   └── AuditRepository.java
│       ├── entity/
│       │   ├── User.java
│       │   ├── Corridor.java
│       │   ├── OrganRecord.java
│       │   └── AuditLog.java
│       └── security/
│           ├── JwtUtil.java
│           └── JwtAuthFilter.java
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/
        │   ├── axios.js
        │   ├── corridorApi.js
        │   ├── routingApi.js
        │   └── allocationApi.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── LiveMap.jsx
        │   ├── CorridorTracker.jsx
        │   └── AuditTable.jsx
        └── pages/
            ├── Dashboard.jsx
            ├── CorridorControlPage.jsx
            ├── OrganMatchingPage.jsx
            └── AuditLogPage.jsx
```

---

## 📡 API Reference

### Base URL: `http://localhost:8080/api`

### Authentication
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/auth/login` | Authenticate and obtain JWT token | ❌ |
| `POST` | `/auth/register` | Register new hospital/coordinator node | 🔒 Admin |

### Green Corridor & Routing
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/corridor/create` | Initialize an active green corridor instance | 🔒 Coordinator |
| `GET` | `/corridor/active` | Fetch all ongoing green corridors | 🔒 Hospital / Authority |
| `POST` | `/routing/calculate` | Compute dynamic fastest path via Dijkstra/A* | 🔒 Coordinator |
| `POST` | `/routing/preempt-signals` | Dispatch EVP signal clearance to traffic API | 🔒 Authority |

### Organ Matching & Compliance
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/allocation/match` | Compute HLA match ranking for donor organ | 🔒 Medical Coordinator |
| `GET` | `/audit/logs` | Fetch immutable compliance and transit history | 🔒 Admin / Regulator |

---

## 🔒 Role-Based Access Control

```
┌─────────────────────────────────────────────────────────┐
│                        LifeGraph                        │
├──────────────┬──────────────────────────┬───────────────┤
│ Hospital /   │ Transit & Police         │ System Admin  │
│ Medical Unit │ Authority                │ & Regulators  │
├──────────────┼──────────────────────────┼───────────────┤
│ Enter donor  │ Receive corridor route   │ Full system   │
│ & recipient  │ alerts                   │ access        │
│ parameters   │                          │               │
│              │ Preempt traffic signals  │ View full     │
│ Run HLA      │ across designated nodes  │ tamper-evident│
│ scoring      │                          │ audit logs    │
│              │ Broadcast ETA updates    │               │
│ Initiate     │ to intersections         │ Oversee node  │
│ corridor     │                          │ integrations  │
└──────────────┴──────────────────────────┴───────────────┘
```

---

## 🛡 Fault Tolerance & Edge Handling

| Incident | Risk | LifeGraph Mitigation Strategy |
|---|---|---|
| **Traffic API Failure** | Loss of dynamic speed feeds | Fallback engine reverts immediately to baseline historical network weights |
| **Network Signal Drops** | Disconnection during ambulance transit | Client-side event queuing with automatic resynchronization upon signal restoration |
| **Signal Preemption Failure** | Intersections fail to flip green automatically | Graceful system degradation: alerts broadcasted directly to manual patrol units |
| **Data Integrity Exposure** | Interception of recipient medical details | Strict JWT token verification and end-to-end data encryption |

---

## 📄 License

This project is licensed under the MIT License.
