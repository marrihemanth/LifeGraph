# LifeGraph — Dynamic Green Corridor & Organ Logistics Optimization System

> **SIH Problem Statement ID:** SIH1732 | **Theme:** Transportation & Logistics (Software)  
> **Team:** Dynamic Programmers  
> *"Every minute a transplant organ spends stuck in traffic is a minute of a human life being lost."*

LifeGraph is an end-to-end intelligent logistics and routing platform designed to eliminate transport delays for organ transplants. By transitioning manual, phone-call-driven green corridors into an automated, API-driven system, LifeGraph dynamically computes optimal paths using real-time traffic data, preempts signals, and ensures fair, tamper-evident allocation.

---

## Technology Stack

| Layer / Component | Technology | Purpose & Implementation |
| :--- | :--- | :--- |
| **Frontend** | React.js, Tailwind CSS | Command dashboard for hospitals, transit coordinators, and traffic authorities |
| **Backend** | Java, Spring Boot | Modular microservices architecture handling routing, organ allocation, and audit trails |
| **Routing Engine** | Dijkstra & A* Algorithms | Dynamic path computation with real-time traffic-weighted graph edges and fallback routing |
| **IoT & Traffic Preemption** | REST APIs, MQTT / WebSockets | Automated signal preemption adhering to Emergency Vehicle Preemption (EVP) standards |
| **Allocation Logic** | Multi-Locus HLA Scoring Engine | UNOS/OPTN-aligned clinical immunological matching for organ recipient pairing |
| **Security & Auth** | JWT, RBAC | Role-Based Access Control protecting sensitive patient records and transit data |
| **Compliance & Standards**| ABDM/ABHA Sandbox, THOTA (1994) | Healthcare data interoperability, tamper-evident audit logging, and legal organ transplant compliance |
| **Containerization & CI/CD**| Docker, Docker Compose | Microservice isolation, reproducible development, and multi-stage container builds |

---

## Core Architecture & Workflow

LifeGraph automates the lifecycle of organ transit across four synchronized phases:
