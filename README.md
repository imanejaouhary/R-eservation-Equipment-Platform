# 🚜 AGRILOC-Reservation-Equipment-Platform

![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1.3-brightgreen?logo=springboot)
![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2025.1.4-brightgreen?logo=spring)
![React](https://img.shields.io/badge/React-19-blue?logo=react)
![Vite](https://img.shields.io/badge/Vite-8-purple?logo=vite)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)

Plateforme web de **réservation et de location d'équipements** reposant sur une architecture **microservices Spring Boot / Spring Cloud** et une interface **React + Vite**. Elle permet aux utilisateurs de rechercher et réserver des équipements, aux agences de gérer leur parc et leurs paiements, et aux administrateurs de superviser la plateforme.

---

## ✨ Fonctionnalités principales

- **Authentification & Comptes** : Inscription, connexion sécurisée (JWT), vérification d'adresse e-mail et gestion du profil utilisateur.
- **Catalogue d'équipements** : Consultation des équipements disponibles, fiches détaillées, gestion des favoris et localisation cartographique (`Leaflet`).
- **Gestion de parc (Agences)** : Ajout, modification et suivi des équipements (`AddEquipment`, `EditEquipment`, `MyEquipments`), tableau de bord agence et suivi des paiements.
- **Réservations & Paiements** : Tunnel de réservation et de paiement (`Checkout`), historique des réservations, suivi des paiements et génération de reçus.
- **Réclamations** : Dépôt et suivi des réclamations par les utilisateurs.
- **Administration** : Espace administrateur protégé par code d'accès (`ADMIN_ACCESS_CODE`) pour la validation des comptes/approbations, la gestion des utilisateurs, des paiements et des réclamations.

---

## 🛠️ Stack technique

| Couche | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router DOM 7, Axios, Leaflet, Lucide React, Sonner, date-fns |
| **Backend** | Java 21, Spring Boot 4.1.3, Spring Cloud 2025.1.4 (Eureka, Config Server, API Gateway), Spring Security + JWT (`jjwt`) |
| **Base de données** | PostgreSQL 16 (`user_db`, `equipment_db`, `reservation_db`, `payment_db`) |
| **DevOps & Outils** | Docker, Docker Compose, Nginx (frontend), Mailpit (serveur SMTP de test local) |

---

## 🏗️ Architecture du projet

```text
R-eservation-Equipment-Platform/
├── backend/
│   ├── discovery-server/      # Serveur de découverte Eureka (port 8761)
│   ├── config-server/         # Serveur de configuration centralisée (port 8888)
│   ├── api-gateway/           # Passerelle API Spring Cloud Gateway (port 8080)
│   ├── user-service/          # Gestion des utilisateurs, auth & JWT (port 8081)
│   ├── equipment-service/     # Gestion du catalogue d'équipements (port 8082)
│   ├── reservation-service/   # Gestion des réservations (port 8083)
│   └── payment-service/       # Gestion des paiements (port 8084)
├── frontend/                  # Application React + Vite servie via Nginx (port 5173)
├── postgres-init/             # Script SQL d'initialisation des bases PostgreSQL
├── infra/                     # Ressources et configurations d'infrastructure
├── docs/                      # Contrats d'API et schémas d'architecture
│   ├── api-contracts/
│   └── architecture/
├── docker-compose.yml         # Orchestration complète des services
├── .env.example               # Modèle des variables d'environnement
├── POSTGRES_SETUP.md          # Guide détaillé de configuration PostgreSQL
├── INFRASTRUCTURE_CHANGES.md  # Notes sur les évolutions d'infrastructure
└── GIT_GUIDE.md               # Bonnes pratiques Git pour l'équipe
```

---

## 📋 Prérequis

- [Docker](https://www.docker.com/) & **Docker Compose** (recommandé pour lancer toute la stack)
- **Git**
- *(Optionnel, pour le développement local hors Docker)* :
  - **Node.js** & **npm** (pour `frontend/`)
  - **Java 21** & **Maven** (pour les microservices `backend/`)

---

## 🚀 Installation et lancement rapide

### 1. Cloner le dépôt

```bash
git clone https://github.com/imanejaouhary/R-eservation-Equipment-Platform.git
cd R-eservation-Equipment-Platform
```

### 2. Configurer les variables d'environnement

Copiez le fichier `.env.example` vers `.env` à la racine du projet et renseignez vos valeurs locales :

```bash
# Linux / macOS / Git Bash
cp .env.example .env
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

> **Important :** La variable `POSTGRES_PASSWORD` est obligatoire dans `.env` pour que Docker Compose démarre. Ne versionnez jamais votre fichier `.env` sur GitHub.

### 3. Lancer la plateforme avec Docker Compose

```bash
docker compose up --build -d
```

Vérifier l'état des conteneurs :

```bash
docker compose ps
```

### 4. Accéder aux services

| Service | URL locale |
| :--- | :--- |
| **Frontend (Application Web)** | http://localhost:5173 |
| **API Gateway** | http://localhost:8080 |
| **Eureka Discovery Server** | http://localhost:8761 |
| **Config Server** | http://localhost:8888 |
| **Mailpit (Interface Web SMTP)** | http://localhost:8025 |
| **PostgreSQL** | `127.0.0.1:5433` (par défaut) |

### 5. Lancement en local sans Docker *(optionnel)*

**Frontend :**

```bash
cd frontend
npm install
npm run dev
```

**Backend (par microservice) :**

```bash
cd backend/<nom-du-service>
./mvnw spring-boot:run
```

> Pour plus de détails sur la base de données, consultez [POSTGRES_SETUP.md](./POSTGRES_SETUP.md).

---

## ⚙️ Variables d'environnement

Principales variables à configurer dans `.env` (voir [.env.example](./.env.example)) :

| Variable | Description | Valeur par défaut (`docker-compose.yml`) |
| :--- | :--- | :--- |
| `POSTGRES_DB` | Nom de la base principale (`equipment-service`) | `equipment_db` |
| `POSTGRES_USER` | Utilisateur PostgreSQL | `equipment_user` |
| `POSTGRES_PASSWORD` | Mot de passe PostgreSQL *(obligatoire)* | — |
| `POSTGRES_PORT` | Mapping port hôte vers PostgreSQL | `127.0.0.1:5433` |
| `APP_FRONTEND_URL` | URL du frontend utilisée par les services | `http://localhost:5173` |
| `ADMIN_ACCESS_CODE` | Code d'accès au portail administrateur | — |
| `MAIL_HOST` | Hôte du serveur SMTP | `mailpit` *(user)* / `sandbox.smtp.mailtrap.io` *(reservation)* |
| `MAIL_PORT` | Port du serveur SMTP | `1025` *(user)* / `2525` *(reservation)* |
| `MAIL_USERNAME` | Identifiant SMTP *(si requis)* | — |
| `MAIL_PASSWORD` | Mot de passe SMTP *(si requis)* | — |

---




## 📄 Licence

© 2026 **AGRILOC** — Tous droits réservés (*All Rights Reserved*).

