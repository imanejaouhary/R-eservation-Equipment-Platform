# 🚜 AGRILOC-Equipment reservation and rental

![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1.3-brightgreen?logo=springboot)
![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2025.1.4-brightgreen?logo=spring)
![React](https://img.shields.io/badge/React-19-blue?logo=react)
![Vite](https://img.shields.io/badge/Vite-8-purple?logo=vite)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)

Web platform for **equipment reservation and rental** built on a **Spring Boot / Spring Cloud microservices** architecture and a **React + Vite** frontend. It enables users to search and book equipment, agencies to manage their fleet and payments, and administrators to oversee the platform.

---

## ✨ Key Features

- **Authentication & Accounts**: Registration, secure login (JWT), email verification, and user profile management.
- **Equipment Catalog**: Browse available equipment, view detailed listings, manage favorites, and explore locations on an interactive map (`Leaflet`).
- **Fleet Management (Agencies)**: Add, edit, and track equipment (`AddEquipment`, `EditEquipment`, `MyEquipments`), agency dashboard, and payment tracking.
- **Reservations & Payments**: Booking and payment flow (`Checkout`), reservation history, payment tracking, and receipt generation.
- **Claims / Complaints**: Submit and track user claims (`ReclamationsPage`).
- **Administration**: Admin portal protected by an access code (`ADMIN_ACCESS_CODE`) for account approvals, user management, payments, and claims handling.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router DOM 7, Axios, Leaflet, Lucide React, Sonner, date-fns |
| **Backend** | Java 21, Spring Boot 4.1.3, Spring Cloud 2025.1.4 (Eureka, Config Server, API Gateway), Spring Security + JWT (`jjwt`) |
| **Database** | PostgreSQL 16 (`user_db`, `equipment_db`, `reservation_db`, `payment_db`) |
| **DevOps & Tools** | Docker, Docker Compose, Nginx (frontend), Mailpit (local SMTP testing server) |

---

## 🏗️ Project Architecture

```text
R-eservation-Equipment-Platform/
├── backend/
│   ├── discovery-server/      # Eureka discovery server (port 8761)
│   ├── config-server/         # Centralized configuration server (port 8888)
│   ├── api-gateway/           # Spring Cloud Gateway API gateway (port 8080)
│   ├── user-service/          # User management, auth & JWT (port 8081)
│   ├── equipment-service/     # Equipment catalog management (port 8082)
│   ├── reservation-service/   # Reservation management (port 8083)
│   └── payment-service/       # Payment management (port 8084)
├── frontend/                  # React + Vite app served via Nginx (port 5173)
├── postgres-init/             # SQL initialization script for PostgreSQL databases
├── infra/                     # Infrastructure resources and configurations
├── docs/                      # API contracts and architecture diagrams
│   ├── api-contracts/
│   └── architecture/
├── docker-compose.yml         # Full service orchestration
├── .env.example               # Environment variables template
├── POSTGRES_SETUP.md          # Detailed PostgreSQL setup guide
├── INFRASTRUCTURE_CHANGES.md  # Infrastructure change notes
└── GIT_GUIDE.md               # Team Git workflow guidelines
```

---

## 📋 Prerequisites

- [Docker](https://www.docker.com/) & **Docker Compose** (recommended to run the full stack)
- **Git**
- *(Optional, for local development outside Docker)*:
  - **Node.js** & **npm** (for `frontend/`)
  - **Java 21** & **Maven** (for `backend/` microservices)

---

## 🚀 Installation & Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/imanejaouhary/R-eservation-Equipment-Platform.git
cd R-eservation-Equipment-Platform
```

### 2. Configure environment variables

Copy `.env.example` to `.env` at the root of the project and fill in your local values:

```bash
# Linux / macOS / Git Bash
cp .env.example .env
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

> **Important:** `POSTGRES_PASSWORD` is required in `.env` for Docker Compose to start. Never commit your `.env` file to GitHub.

### 3. Start the platform with Docker Compose

```bash
docker compose up --build -d
```

Check container status:

```bash
docker compose ps
```

### 4. Access the services

| Service | Local URL |
| :--- | :--- |
| **Frontend (Web App)** | http://localhost:5173 |
| **API Gateway** | http://localhost:8080 |
| **Eureka Discovery Server** | http://localhost:8761 |
| **Config Server** | http://localhost:8888 |
| **Mailpit (SMTP Web UI)** | http://localhost:8025 |
| **PostgreSQL** | `127.0.0.1:5433` (default) |

### 5. Run locally without Docker *(optional)*

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

**Backend (per microservice):**

```bash
cd backend/<service-name>
./mvnw spring-boot:run
```

> For more details on the database setup, see [POSTGRES_SETUP.md](./POSTGRES_SETUP.md).

---

## ⚙️ Environment Variables

Main variables to configure in `.env` (see [.env.example](./.env.example)):

| Variable | Description | Default (`docker-compose.yml`) |
| :--- | :--- | :--- |
| `POSTGRES_DB` | Main database name (`equipment-service`) | `equipment_db` |
| `POSTGRES_USER` | PostgreSQL username | `equipment_user` |
| `POSTGRES_PASSWORD` | PostgreSQL password *(required)* | — |
| `POSTGRES_PORT` | Host port mapping to PostgreSQL | `127.0.0.1:5433` |
| `APP_FRONTEND_URL` | Frontend URL used by backend services | `http://localhost:5173` |
| `ADMIN_ACCESS_CODE` | Access code for the admin portal | — |
| `MAIL_HOST` | SMTP server host | `mailpit` *(user)* / `sandbox.smtp.mailtrap.io` *(reservation)* |
| `MAIL_PORT` | SMTP server port | `1025` *(user)* / `2525` *(reservation)* |
| `MAIL_USERNAME` | SMTP username *(if required)* | — |
| `MAIL_PASSWORD` | SMTP password *(if required)* | — |

---

## 📄 License

© 2026 **AGRILOC** — All Rights Reserved.
