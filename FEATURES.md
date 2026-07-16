# 🛡️ Sentinel-IQ — Feature Documentation

<div align="center">

**AI-Powered Insider Threat Detection & Security Monitoring Platform**

*Protecting organizations from within — powered by AI, secured by design.*

![Status](https://img.shields.io/badge/status-active--development-brightgreen)
![AI](https://img.shields.io/badge/AI-Isolation%20Forest%20%7C%20LLM-blueviolet)
![Security](https://img.shields.io/badge/security-enterprise--grade-critical)
![Stack](https://img.shields.io/badge/stack-MERN%20%2B%20Python-informational)

</div>

---

## 📖 Overview

**Sentinel-IQ** is an AI-driven cybersecurity platform built to detect, explain, and respond to **insider threats** within an organization — particularly designed for the sensitivity of banking and enterprise environments. It combines **real-time activity monitoring**, **machine learning–based anomaly detection**, and **explainable AI (XAI)** to give administrators complete visibility into employee behavior while keeping customer data protected at every step.

The platform is organized into three functional pillars:

| Pillar | Description |
|---|---|
| 🔐 **Access & Identity Security** | Role-based access, time/geo restrictions, secure token management |
| 📊 **Monitoring & Forensics** | Real-time activity logs, file tracking, audit trails |
| 🤖 **AI Intelligence Layer** | Risk scoring, anomaly detection, and explainable AI decisions |

---

## 📑 Table of Contents

1. [Core Security & Access Control](#-core-security--access-control)
2. [Monitoring, Logging & Forensics](#-monitoring-logging--forensics)
3. [AI-Powered Intelligence Layer](#-ai-powered-intelligence-layer)
4. [Customer-Facing Features](#-customer-facing-features)
5. [Frontend & Experience](#-frontend--experience)
6. [Optional / Stretch Features](#-optional--stretch-features)
7. [System Architecture Snapshot](#-system-architecture-snapshot)

---

## 🔐 Core Security & Access Control

### 1. Role-Based Authentication & Authorization (RBAC)
Secure, role-specific access control separating **Admin** and **Employee** privileges.
- Admins can create, suspend, reactivate, and permanently delete employee accounts.
- Suspended employees are blocked at login with a clear, professional notification.
- Foundation layer for every other permission-gated feature in the platform.

### 2. Time-Based Access Control
Restricts sensitive system/data access to predefined working hours.
- Out-of-window access requests require a **business justification** and **acknowledgment**.
- Automatically triggers a security alert and raises the employee's **Risk Score**.
- Every attempt is logged with timestamp, IP, and device metadata.

### 3. Geo-Location Based Access Control
Validates login origin against approved countries/regions.
- Instantly denies access from untrusted or restricted locations.
- Escalates to a **Critical Security Alert** with full device/IP/geo context.
- Feeds directly into the Risk Score engine.

### 4. Human Verification Before Sensitive Data Access *(Optional)*
CAPTCHA-style "Are you human?" challenge gating access to sensitive customer data.
- Failed/skipped attempts are logged and penalized via Risk Score.
- Repeated failures can trigger AI-recommended or automatic suspension.

### 5. Secure Authentication Token Management *(Optional)*
Production-grade JWT implementation:
- RS256-signed tokens with strong secret/key management.
- Passwords hashed with **bcrypt/Argon2** (salted — distinct from token signing).
- HTTP-only, Secure cookies to mitigate XSS; automatic invalidation on logout/suspension.
- Every failed auth attempt is logged for anomaly detection.

---

## 📊 Monitoring, Logging & Forensics

### 6. Real-Time Employee Activity Monitoring
Continuously tracks logins, data access, downloads, profile edits, and permission changes.
- Maintains a **live audit trail** with instant admin notification on high-risk actions.

### 7. Employee Account & Risk Monitoring
Combines RBAC with a **dynamic Risk Score** engine.
- Real-time alerts once an employee crosses the High-Risk threshold.
- Every account action and suspicious event is permanently logged.

### 8. Activity Tracking & Log Management
Enterprise-style audit logging with:
- Timestamps, employee identity, IP address, and device fingerprints.
- Searchable/filterable logs for Super Admins.
- **Export to CSV, Excel, or PDF** for compliance and forensic review.

### 9. Justified Data Download Workflow
Before downloading sensitive data, employees must:
- Provide a valid **business justification**.
- Explicitly acknowledge responsibility for data handling and confidentiality.
- Both are permanently stored in the Audit Logs alongside download metadata.

### 10. Device & IP Address Monitoring
Captures device, browser, and IP details on every sensitive action.
- Flags logins from unknown devices or unexpected locations as suspicious activity.

### 11. Secure File Tracking & Data Leak Protection
Enterprise-grade document traceability system.
- Every download generates a unique **File Tracking ID (UUID)** linked to employee, device, session, IP, and risk score at time of download.
- **"Track Your File"** admin dashboard module: search by Tracking ID to see the complete access timeline.
- Optional **invisible watermarking** for PDFs to trace leaked documents back to their source.
- Automatic alerts for suspicious download patterns (burst downloads, unfamiliar devices/locations, abnormal volume).

---

## 🤖 AI-Powered Intelligence Layer

### 12. AI-Based Automatic Account Suspension
When an employee's Risk Score crosses a critical threshold, the system auto-suspends the account, force-logs-out the session, and immediately alerts the Super Admin — with full context stored in the audit trail.

### 13. AI-Powered Security Agent
A continuously running analysis agent that:
- Scans activity logs in near real time for suspicious patterns.
- Dynamically updates Risk Scores based on severity/frequency of events.
- Recommends — or automatically triggers — suspension at critical thresholds.

### 14. AI-Powered Automated Risk Analysis (Isolation Forest)
Production ML pipeline using **Scikit-learn's Isolation Forest**:
- Dedicated Python microservice, exposed via REST API (FastAPI/Flask), integrated with the Node.js backend.
- Learns each employee's behavioral baseline (login patterns, access habits, download volume) and flags statistically anomalous deviations.
- Fully automated background analysis — recalculates risk continuously as new events arrive.
- Configurable suspension threshold, retrainable model.

### 15. Explainable AI (XAI) — "Why Was I Flagged?"
Every AI decision comes with a **human-readable explanation**, not just a number.
- Employees see plain-language reasons behind risk changes or suspensions.
- Admins see deeper technical explanations (anomaly triggers, historical deviation, contributing events).
- Powered by **Grok API** (fast, real-time explanations) with **NVIDIA API** as fallback/advanced-reasoning backend.

### 16. Secure AI Explanation Pipeline (LangChain + LangGraph)
A privacy-first orchestration layer sitting between the ML engine and the LLMs:

```
Employee Activity → Audit Logs → Isolation Forest → LangChain/LangGraph Agent → Grok/NVIDIA LLM → Explanation
```

- **Sanitizes all sensitive data** — customer names, account numbers, PII, and raw logs are stripped before anything reaches the LLM.
- Converts raw events into minimal, structured summaries (e.g., *"Risk Score: 72%, Multiple failed logins, Unknown device"*) — never raw records.
- LangGraph manages the full workflow: validate → fetch ML result → sanitize → build context → prompt → call LLM → validate output → store explanation.
- Enforces **principle of least privilege** for the LLM at every step.

### 17. Behavioral Baseline Detection *(Optional)*
ML-based anomaly detection that learns individual employee norms (login time, location, access patterns) and flags deviations from personal history rather than generic rules.

### 18. Honeytoken Detection *(Optional)*
Decoy customer records that no legitimate employee should ever touch — any interaction is an instant, high-confidence insider-threat signal.

### 19. Dynamic Access Control *(Optional)*
Instead of a binary suspend/allow, high-risk employees are automatically stepped down to restricted permissions (no downloads/exports) pending admin review.

### 20. AI Security Assistant (Natural-Language Queries) *(Optional)*
A chatbot for admins to ask things like *"Show all high-risk employees"* or *"Who downloaded customer data today?"* and get instant, context-aware answers.

---

## 👥 Customer-Facing Features

### 21. Customer Transparency Dashboard
Lets customers securely view all activity on their own account.
- Recent transactions, employee access logs (who/why/when), download history, and login events.
- Real-time notifications for sensitive actions on their account.
- **Secured with credential + OTP/MFA login** — no access via account number alone.
- Built-in option for customers to directly report suspicious activity.

### 22. Customer Onboarding by Authorized Employees
Role-gated customer registration workflow.
- Validates mandatory fields and prevents duplicate/incomplete records.
- Every onboarding action is logged with employee identity, timestamp, and IP for compliance.

---

## 🎨 Frontend & Experience

### 23. Cybersecurity-Themed Landing Page
A premium, animated marketing/landing experience built to match the platform's identity.
- **Sections:** responsive navbar (with Employee Login), animated hero, About, feature grid, live-style dashboard preview (line/bar/pie charts, risk cards), stat highlights, and a full footer.
- **Motion:** Framer Motion–driven scroll reveals, fade/slide transitions, hover interactions, floating elements, and glowing backgrounds.
- **Aesthetic:** glassmorphism, gradients, and a futuristic dark theme — fully responsive across devices.

---

## 🧩 Optional / Stretch Features

| # | Feature | Value Add |
|---|---|---|
| 1 | Human Verification | Blocks bot/automated data access |
| 2 | Secure JWT Token Management | Hardened auth layer |
| 3 | Explainability summaries | Faster admin decision-making |
| 4 | Behavioral Baseline Detection | Personalized anomaly detection |
| 5 | Honeytoken Detection | High-confidence insider-threat trap |
| 6 | Dynamic Access Control | Graceful risk response vs. hard suspension |
| 7 | AI Security Assistant | Natural-language security insights |

---

## 🏗️ System Architecture Snapshot

```mermaid
flowchart TD
    A["🖥️ React Frontend<br/>Employee · Admin · Customer Portal"] -->|REST API| B["🟢 Node.js Backend<br/>Auth · RBAC · Business Logic"]
    B -->|Read / Write| C[("🗄️ MongoDB<br/>Audit Logs · Users · File Tracking")]
    B -->|Activity Events| D["🐍 Python AI Microservice<br/>Isolation Forest · Risk Scoring"]
    D -->|Structured Risk Data| E["🔗 LangChain + LangGraph Agent<br/>Sanitization · Orchestration"]
    E -->|Sanitized Context Only| F{"🤖 LLM Explanation Layer"}
    F -->|Primary, low-latency| G["⚡ Grok API"]
    F -->|Fallback / deep reasoning| H["🧠 NVIDIA API"]
    G --> I["📋 Human-Readable Explanation"]
    H --> I
    I -->|Stored + Displayed| B

    classDef frontend fill:#6366f1,stroke:#4338ca,color:#fff,stroke-width:2px
    classDef backend fill:#10b981,stroke:#047857,color:#fff,stroke-width:2px
    classDef data fill:#f59e0b,stroke:#b45309,color:#fff,stroke-width:2px
    classDef ai fill:#8b5cf6,stroke:#6d28d9,color:#fff,stroke-width:2px
    classDef llm fill:#ec4899,stroke:#be185d,color:#fff,stroke-width:2px

    class A frontend
    class B backend
    class C data
    class D,E ai
    class F,G,H,I llm
```

> 💡 This diagram renders automatically on GitHub, GitLab, and most modern Markdown viewers — no external image needed.

---

<div align="center">

**Sentinel-IQ** — *Because the biggest threats aren't always outside the firewall.*

</div>