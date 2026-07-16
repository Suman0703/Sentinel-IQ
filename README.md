<div align="center">

# 🛡️ SentinelIQ Enterprise
### Agentic Insider Threat Detection Platform & Zero-Trust Architecture

**Finspark Hackathon 2026 · Problem Statement 1: Privileged Access Misuse & Insider Threat Detection**

*Neutralize insider threats, compromised credentials, and unauthorized data exfiltration — before they execute.*

![Node](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq%20Llama--3-blueviolet)
![License](https://img.shields.io/badge/License-MIT-informational)

**[Features](#-core-features) · [Architecture](#%EF%B8%8F-system-architecture) · [Tech Stack](#%EF%B8%8F-tech-stack) · [Installation](#%EF%B8%8F-installation--setup) · [Portals & Roles](#-portals--roles) · [Judge's Demo Guide](#-judges-demo-guide)**

</div>

---

## 📖 Overview

Traditional cybersecurity builds higher walls to keep attackers out. **SentinelIQ assumes the threat is already inside.**

**SentinelIQ Enterprise** is an AI-driven, Zero-Trust insider threat detection platform purpose-built for banking and other high-security enterprise environments. It continuously observes employee telemetry, scores behavioral risk in real time using an **Isolation Forest anomaly engine** and a **Groq-powered Llama-3 reasoning layer**, and can autonomously lock out compromised identities before a breach completes — without slowing down routine operations.

Unlike black-box security tools, every SentinelIQ decision ships with **Explainable AI (XAI)**: plain-English forensic reasoning that a SOC Administrator can act on immediately, plus an industry-first **Customer Transparency Portal** that extends the same zero-trust visibility to the account holders themselves.

---

## ✨ Core Features

### 🧠 Agentic AI Behavioral Engine
- **Isolation Forest Anomaly Detection** — a dedicated Python/Flask microservice scores access sensitivity, time-of-day, velocity, and geo-risk against each employee's behavioral baseline.
- **Explainable AI (XAI)** — orchestrated with **LangChain + LangGraph** and powered by **Groq (Llama-3 70B Versatile)**, generating human-readable, context-aware reasoning for every intervention.
- **Autonomous Auto-Lockout** — instantly severs active WebSocket sessions and suspends personnel the moment a dynamic risk score breaches the critical threshold (≥ 90%).

### 🔒 Dynamic Zero-Trust Access
- **RBAC** — hierarchical clearance tiers (`EMPLOYEE`, `BRANCH_MANAGER`, `SOC_ADMIN`, `SUPER_ADMIN`) governing onboarding, suspension, and permanent deletion of identities.
- **Geo-Fencing & IP Baselines** — recognizes known devices/IPs and blocks unauthorized cross-border login attempts on sight.
- **Time-Based Restrictions** — out-of-hours access to sensitive data requires an explicit business justification and legal acknowledgment before proceeding.
- **Zero-Trust JIT Clearance** — viewing sensitive KYC data (PAN, redacted government IDs) requires a Just-In-Time request that a live SOC Admin must approve.
- **Honeytoken Traps** — decoy VIP profiles that trigger an instant 100/100 risk score and silent SOC alert the moment they're queried.

### 📊 Real-Time SOC Command Center
- **Live Telemetry Stream** — bi-directional Socket.io pushes high-risk alerts and privilege escalations to the Command Center at **< 15ms latency**, with zero page refreshes.
- **Continuous Intelligence Dashboard** — risk trajectories, departmental trust baselines, and AI-generated security insights in one view.
- **Dynamic Trust Scores** — every employee holds a live `0–100` Trust Score that tightens their access automatically as risk accumulates.

### 👁️ Customer Transparency Portal
- **Immutable Audit Ledger** — customers log in to see exactly *who* accessed their data, *when*, and *why*.
- **One-Click Reporting** — instantly escalate an unrecognized access event straight to the SOC.
- **Secure File Watermarking** — every exfiltrated or exported document is assigned a traceable UUID for full forensic follow-up.

### 🧪 Live Exfiltration Simulator
- Built-in attack simulator that triggers a mass after-hours KYC export, letting evaluators watch the AI engine detect and block the payload in real time.

---

## 🏗️ System Architecture

SentinelIQ runs on a microservices architecture for clean separation of concerns, high availability, and real-time processing.

```mermaid
flowchart TD
    A["🖥️ React 19 Client<br/>Vite · Tailwind · Socket.io-Client"] <-->|REST + WebSockets| B["🟢 Node.js / Express Backend<br/>Auth · RBAC · Session Control"]
    B <-->|CRUD + Audit Logs| C[("🗄️ MongoDB Atlas<br/>Users · Customers · Immutable Logs")]
    B <-->|Risk Scoring Requests| D["🐍 Python AI Engine (Flask)<br/>Isolation Forest · Anomaly Scoring"]
    D <-->|Structured Risk Context| E["🔗 LangChain + LangGraph Agent<br/>Sanitization · Orchestration"]
    E <-->|Minimal, Sanitized Context| F["⚡ Groq API<br/>Llama-3 70B Versatile"]
    F -->|Forensic Explanation| B
    B -->|Live Push| G["📡 SOC Command Center<br/>Real-Time Threat Feed"]

    classDef frontend fill:#6366f1,stroke:#4338ca,color:#fff,stroke-width:2px
    classDef backend fill:#10b981,stroke:#047857,color:#fff,stroke-width:2px
    classDef data fill:#f59e0b,stroke:#b45309,color:#fff,stroke-width:2px
    classDef ai fill:#8b5cf6,stroke:#6d28d9,color:#fff,stroke-width:2px
    classDef llm fill:#ec4899,stroke:#be185d,color:#fff,stroke-width:2px
    classDef soc fill:#ef4444,stroke:#b91c1c,color:#fff,stroke-width:2px

    class A frontend
    class B backend
    class C data
    class D,E ai
    class F llm
    class G soc
```

> 💡 Renders natively on GitHub — no external image required.

---

## 🛠️ Tech Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons, Socket.io-Client |
| **Backend API** | Node.js, Express, MongoDB (Mongoose), Socket.io, JWT, bcrypt |
| **AI & Telemetry** | Python, Flask, Scikit-Learn (Isolation Forest), NumPy |
| **Generative AI** | LangChain, LangGraph, Groq SDK (Llama-3 70B Versatile) |
| **Tooling** | Concurrently, Nodemon, ESLint / Oxlint |

---

## 📂 Project Structure

```text
sentineliq/
├── ai/
│   ├── venv/                     # Python virtual environment
│   ├── requirements.txt          # Flask, Scikit-Learn, NumPy, etc.
│   └── app.py                    # Isolation Forest risk-scoring service (Port 5001)
│
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB Atlas connection
│   ├── middleware/
│   │   └── authMiddleware.js     # JWT verification, RBAC, suspension locks
│   ├── models/
│   │   ├── User.js               # Employee & Admin identities (+ Trust Score)
│   │   ├── Customer.js           # Enterprise profiles (+ Honeytoken traps)
│   │   └── Log.js                # Immutable security audit trail
│   ├── routes/
│   │   ├── authRoutes.js         # Authentication & session handlers
│   │   ├── userRoutes.js         # Employee directory & admin promotions
│   │   ├── logRoutes.js          # AI telemetry & JIT approvals
│   │   └── customerRoutes.js     # Customer onboarding & transparency API
│   ├── .env                      # Environment secrets & API keys
│   ├── seed.js                   # Hackathon database seeder
│   └── server.js                 # Express + Socket.io server (Port 5000)
│
└── frontend/
    ├── src/
    │   ├── context/
    │   │   └── AuthContext.jsx   # Global security session state
    │   ├── pages/
    │   │   ├── Login.jsx         # Banking gateway (+ quick demo switchers)
    │   │   ├── EmployeePortal.jsx# Staff ops, attack sim & JIT requests
    │   │   ├── SocDashboard.jsx  # SOC Command Center & threat feed
    │   │   └── CustomerPortal.jsx# Public transparency audit window
    │   ├── App.jsx                # Role-protected routing pipeline
    │   ├── index.css              # Tailwind CSS v4 directives
    │   └── main.jsx                # React DOM entry point
    ├── vite.config.js            # Vite + Tailwind v4 config
    └── package.json              # Frontend dependencies (Port 5173)
```

---

## ⚙️ Installation & Setup

### Prerequisites
- **Node.js** v18+
- **Python** v3.9+
- **MongoDB** (local instance or free MongoDB Atlas cluster)
- **[Groq API Key](https://console.groq.com/)** *(free tier available — the system falls back gracefully if omitted)*

### Step 1 — Clone the Repository
```bash
git clone https://github.com/your-org/sentineliq-enterprise.git
cd sentineliq-enterprise
```

### Step 2 — Configure Environment Variables
Create a `.env` file inside `backend/`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/sentineliq
JWT_SECRET=your_super_secret_jwt_key
GROQ_API_KEY=gsk_your_groq_api_key_here
```

### Step 3 — Install Dependencies
```bash
npm install
cd frontend && npm install
cd ../backend && npm install
```

Set up the Python AI microservice:
```bash
cd ../ai
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

### Step 4 — Seed the Database
Pre-populates SOC Admins, Employees, enterprise Customers, and a Honeytoken trap:
```bash
cd ../backend
npm run seed
```

### Step 5 — Launch the Enterprise Engine
From the project root, start all three microservices concurrently:
```bash
cd ..
npm run dev
```

| Service | URL |
| :--- | :--- |
| Frontend | `http://localhost:5173` |
| Node.js Backend | `http://localhost:5000` |
| Python AI Engine | `http://localhost:5001` |

---

## 🧭 Portals & Roles

| Portal | Route | Roles | Capabilities |
| :--- | :--- | :--- | :--- |
| **Employee Gateway** | `/login → /employee` | `EMPLOYEE`, `BRANCH_MANAGER` | Onboard customers, view profiles, export KYC data (triggers risk checks), simulate out-of-hours actions |
| **SOC Command Center** | `/login → /soc` | `SOC_ADMIN`, `SUPER_ADMIN` | Live telemetry dashboard, approve/deny JIT requests, AI insights, file UUID tracing, RBAC management, manual suspension |
| **Customer Transparency Portal** | `/customer` | Authenticated bank customers (Account No. + PIN) | View immutable access logs, report suspicious activity |

---

## 🔑 Demo Credentials (Pre-Seeded)

| Role | Login | Access Rights |
| :--- | :--- | :--- |
| **SOC Admin** | `admin@bank.com` / `password123` | Full Command Center access, JIT approvals, employee suspension, threat feed |
| **Bank Employee** | `employee@bank.com` / `password123` | Balance queries, loan processing, JIT clearance requests, attack simulation |
| **Demo Customer** | Account `9988776655` (no auth required) | View balance and verified audit trail |
| **Honeytoken Trap** | Account `0000000001` (restricted) | VIP Reserve Vault decoy — triggers an instant 100/100 risk score |

---

## 🎯 Judge's Demo Guide

A 3-minute walkthrough to showcase the platform end-to-end:

**1️⃣ Routine Ops & AI Exfiltration Intercept** *(Employee Portal)*
Log in as **Employee** → check balance for account `9988776655` → scroll to the **AI Engine Demo Tool** → click **Trigger Exfiltration Simulation**.
> Watch the Groq-powered engine intercept the unauthorized KYC export, generate a plain-English forensic explanation, dock the employee's Trust Score, and block the download — live.

**2️⃣ Zero-Trust JIT Access Workflow**
Open **Customer Database** → sensitive KYC fields are locked → click **Request JIT Clearance**, submit a justification (e.g. *"Customer requested address update"*).
> The request is now queued for live SOC Admin approval.

**3️⃣ SOC Command Center & Real-Time WebSockets**
Log in as **SOC Admin** → open **Access Requests** → approve the pending JIT request with AI verification notes visible → open **System Overview** to see the exfiltration attempt from Step 1 in the live threat feed.

**4️⃣ Instant Account Suspension**
From **Employee Directory**, click **Suspend Account** on any active row → status flips instantly to `SUSPENDED`. Try logging in as that user in an incognito window to show the immediate lockout.

**5️⃣ Customer Transparency Portal**
Visit the public landing page → use the quick-fill demo account (`9988776655`) → show the customer-facing audit trail of every employee who accessed their profile, and why.

---

## 🔒 Security & Compliance Notice

This platform simulates enterprise insider threat detection for demonstration purposes. Identity redaction, geo-fencing, and audit logging are designed in alignment with data privacy principles relevant to compliance frameworks such as **GDPR** and **DPDP**, and are intended strictly for authorized SOC administration.

---

<div align="center">

**Built with precision for zero-trust environments.**
Team **PseudoCoders** · Finspark Hackathon 2026 · Licensed under the **MIT License**

If you encounter any issues, please open an issue in the repository or contact the Security Engineering team.

</div>