# 🫀 LifeGraph — Dynamic Green Corridor & Organ Logistics Optimization System

<div align="center">

![Java](https://img.shields.io/badge/Java-17+-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)
![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Enabled-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**An automated green corridor optimization platform designed to eliminate transport delays for organ transplants with role-segregated access for Hospital Coordinators and Ambulance Drivers.**

[Workflow](#-system-workflow) · [Role-Based Access](#-role-based-access--permissions) · [Tech Stack](#-tech-stack) · [Project Structure](#-project-structure) · [Getting Started](#-getting-started) · [API Reference](#-api-reference) · [Fault Tolerance](#-fault-tolerance--edge-handling)

</div>

---

## 📋 Overview

**LifeGraph** resolves critical ischemic time constraints during organ transplants by replacing manual phone-call-driven coordination with an automated, API-driven transit engine.

The platform enforces strict role-based access control (RBAC):
- **Hospital Coordinators** manage donor/recipient matching via multi-locus HLA scoring, initiate dynamic green corridors, request traffic signal preemption, and track end-to-end logistics.
- **Ambulance Drivers** have a dedicated, distraction-free interface restricted strictly to viewing the turn-by-turn route, live corridor ETA, and real-time transit directions.

---

## 🔄 System Workflow

```
[ Donor Hospital Coordinator ]
              │
              ▼
   [ HLA Matching Engine ]
   (Multi-locus compatibility scoring)
              │
              ▼
[ Select Recipient & Create Corridor ]
              │
              ├───► [ Routing Engine (Dijkstra / A*) ] ───► Computes dynamic lowest-congestion path
              │
              ├───► [ Signal Preemption (EVP API) ]   ───► Sends automated clear requests to traffic authority
              │
              └───► [ Active Mission Dispatched ]
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
[ Hospital Coordinator Portal ]         [ Driver View (Restricted) ]
- Full audit logs                       - Live navigation map
- Inter-hospital telemetry              - Real-time ETA updates
- Signal clearance status               - Corridor route ONLY
- Medical records                       - (No medical/matching data)
            │                                     │
            └──────────────────┬──────────────────┘
                               ▼
               [ Safe Delivery at Recipient OR ]
                               │
                               ▼
            [ Immutable Audit Log Generated (THOTA) ]
```

---

## 🔒 Role-Based Access & Permissions

```
┌────────────────────────────────────────┬──────────────────┬──────────────────┐
│ Feature / Resource                     │ Hospital Admin   │ Ambulance Driver │
├────────────────────────────────────────┼──────────────────┼──────────────────┤
│ Donor & Recipient Intake               │        ✅        │        ❌        │
│ Run HLA Multi-Locus Compatibility      │        ✅        │        ❌        │
│ Create & Cancel Green Corridors        │        ✅        │        ❌        │
│ Trigger Signal Preemption (EVP)        │        ✅        │        ❌        │
│ View Compliance Logs & Audit Trail     │        ✅        │        ❌        │
│ View Live Turn-by-Turn Corridor Route  │        ✅        │        ✅        │
│ Receive Dynamic ETA & Traffic Updates  │        ✅        │        ✅        │
│ Medical Record & Patient Information   │        ✅        │        ❌        │
└────────────────────────────────────────┴──────────────────┴──────────────────┘
```

---

## 🛠 Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| **React** | 18.x | Declarative UI library for hospital dashboards and mobile-friendly driver view |
| **Vite** | 5.x | Next-generation frontend build tool and local dev server |
| **Tailwind CSS** | 3.x | Utility-first CSS framework for responsive operational views |
| **Axios** | Latest | Promise-based HTTP client for API consumption |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| **Java** | 17+ | Core object-oriented programming language |
| **Spring Boot** | 3.x | Enterprise application framework for RESTful microservices |
| **Spring Data JPA**| Latest | Data persistence, ORM, and repository abstraction layer |
| **Maven** | 3.9+ | Build lifecycle, dependency management, and packaging |

### Security & Authentication
| Technology | Purpose |
|---|---|
| **Spring Security** | Fine-grained endpoint filtering and security context management |
| **JSON Web Tokens (JJWT)** | Stateless bearer token authentication |
| **Role-Based Access Control (RBAC)** | Strict policy separation between `ROLE_HOSPITAL` and `ROLE_DRIVER` |

### Database & Storage
| Technology | Purpose |
|---|---|
| **PostgreSQL** | Primary relational database for corridors, user profiles, and spatial nodes |
| **H2 Database** | Lightweight in-memory database used for local unit and integration tests |

### Routing & Optimization Algorithms
| Algorithm / Model | Purpose |
|---|---|
| **Dijkstra's Algorithm** | Shortest path computation across static graph topology |
| **A\* Search Algorithm** | Heuristic-accelerated dynamic routing factoring live traffic edge weights |
| **Multi-Locus HLA Matching** | Immunological scoring model for clinical donor-recipient allocation |

### Infrastructure, IoT & Protocols
| Component | Purpose |
|---|---|
| **Docker & Docker Compose** | Containerized orchestration and multi-service deployment |
| **Emergency Vehicle Preemption (EVP)** | Standardized communication protocol for automated traffic light preemption |
| **ABDM / ABHA Sandbox** | Healthcare data architecture and regulatory compliance alignment |

---

## 📁 Project Structure

```
LifeGraph/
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
│       │   ├── DriverNavigationController.java      # Driver-exclusive route endpoint
│       │   ├── AllocationController.java
│       │   └── AuditController.java
│       ├── service/
│       │   ├── AuthService.java
│       │   ├── CorridorService.java
│       │   ├── RoutingEngineService.java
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
│       │   └── AuditLogRepository.java
│       ├── entity/
│       │   ├── User.java
│       │   ├── Role.java                            # HOSPITAL_ADMIN, DRIVER
│       │   ├── Corridor.java
│       │   ├── OrganRecord.java
│       │   └── AuditLog.java
│       └── security/
│           ├── JwtUtil.java
│           ├── JwtAuthFilter.java
│           └── UserDetailsServiceImpl.java
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── routes/
        │   ├── AppRoutes.jsx
        │   ├── ProtectedRoute.jsx
        │   └── DriverRouteGuard.jsx                 # Blocks driver from hospital pages
        ├── api/
        │   ├── axios.js
        │   ├── authApi.js
        │   ├── corridorApi.js
        │   └── driverNavigationApi.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── LiveMap.jsx
        │   └── ETAIndicator.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── hospital/
            │   ├── HospitalDashboard.jsx
            │   ├── CreateCorridorPage.jsx
            │   ├── HLAMatchingPage.jsx
            │   └── AuditLogsPage.jsx
            └── driver/
                └── DriverRouteView.jsx              # Restricted UI: map & directions only
```

---

## 🚀 Getting Started

### Prerequisites
- **Java 17** or higher
- **Node.js** (v18+) and **npm**
- **Docker** and **Docker Compose**
- **Maven** (or use the included wrapper `./mvnw`)

---

### 1. Clone the Repository
```bash
git clone [https://github.com/marrihemanth/LifeGraph.git](https://github.com/marrihemanth/LifeGraph.git)
cd LifeGraph
```

---

### 2. Environment Variables
Create an environment file:
```bash
cp .env.example .env
```
Populate `.env` with your credentials:
```env
SERVER_PORT=8080
JWT_SECRET=your_super_secret_jwt_key_here
TRAFFIC_API_KEY=your_traffic_data_provider_key
DATABASE_URL=jdbc:postgresql://postgres:5432/lifegraph
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
```

---

### 3. Run with Docker (Recommended)
```bash
docker-compose up --build -d
```
Access the services at:
- **Web App:** `http://localhost:5173`
- **Backend API:** `http://localhost:8080`
- **API Documentation:** `http://localhost:8080/swagger-ui.html`

---

### 4. Local Development Setup

#### Backend
```bash
cd backend
./mvnw clean install
./mvnw spring-boot:run
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 📡 API Reference

### Base URL: `http://localhost:8080/api`

### Authentication
| Method | Endpoint | Description | Permitted Roles |
|---|---|---|---|
| `POST` | `/auth/login` | User login (returns JWT token and role) | Public |
| `POST` | `/auth/register` | Register new user account | Public / Admin |

### Ambulance Driver Endpoints (Restricted Access)
| Method | Endpoint | Description | Permitted Roles |
|---|---|---|---|
| `GET` | `/driver/active-corridor` | Get the assigned active corridor details | `ROLE_DRIVER` |
| `GET` | `/driver/route/{corridorId}` | Get turn-by-turn route path and waypoints ONLY | `ROLE_DRIVER` |
| `POST` | `/driver/telemetry` | Send live GPS coordinates from ambulance | `ROLE_DRIVER` |

### Hospital Coordinator Endpoints
| Method | Endpoint | Description | Permitted Roles |
|---|---|---|---|
| `POST` | `/corridor/create` | Initialize corridor mission with hospitals and organ data | `ROLE_HOSPITAL` |
| `POST` | `/corridor/{id}/preempt-signals`| Trigger Emergency Vehicle Preemption along route | `ROLE_HOSPITAL` |
| `POST` | `/allocation/hla-score` | Compute compatibility score across candidate recipients | `ROLE_HOSPITAL` |
| `GET` | `/audit/logs` | Fetch legal and operational audit logs | `ROLE_HOSPITAL` |

---

## 🛡 Fault Tolerance & Edge Handling

| Failure Scenario | Risk | System Mitigation |
|---|---|---|
| **Traffic Data Outage** | Route calculations stall | Fallback engine uses static historical road network weights immediately |
| **Network Signal Loss** | Driver app drops connectivity in tunnels | Client caches complete route locally; telemetry buffers offline and pushes on reconnect |
| **Signal Preemption Timeout** | Automated intersection fails to respond | Degrades gracefully by alerting the nearest police dispatch unit |
| **Unauthorized Data Access** | Driver attempts to read patient medical records | API-level RBAC blocks any endpoint outside `/api/driver/*` with HTTP 403 Forbidden |

---

## 📄 License

This project is licensed under the MIT License.
