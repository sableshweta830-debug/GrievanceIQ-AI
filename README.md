# GrievanceIQ AI

AI-Powered Grievance Root-Cause Intelligence and Repeat-Complaint Prevention System.

**Live Website:** [Open GrievanceIQ AI](https://grievanceiq-ai.loca.lt)

**GitHub Repository:**
https://github.com/sableshweta830-debug/GrievanceIQ-AI

## Project Features
- Smart Grievance Registration
- AI-Based Complaint Classification
- Repeat Complaint Detection
- Root-Cause Intelligence
- AI-Powered Preventive Recommendations
- Interactive Analytics Dashboard
- Complaint Tracking

> **Detect the Cause. Prevent the Repeat.**

- **Local Web App URL**: `http://localhost:5173`
- **Local API Docs (Swagger)**: `http://127.0.0.1:8000/docs`

An AI-powered grievance root-cause intelligence and repeat-complaint prevention platform built with **React + Vite + Tailwind CSS + Recharts** and **FastAPI + SQLite + Scikit-learn**.

## Features

- **Enterprise Landing & SaaS Dashboard**: Light/dark mode, 6 live KPI cards, and 5 interactive Recharts visualizations computed directly from SQLite.
- **AI Grievance Classification**: NLP keyword & rule-based classification (category, department, main issue, keywords, priority, sentiment) with manual admin override.
- **Repeat Complaint Detection**: TF-IDF vectorization + cosine similarity + location/category context with configurable similarity threshold.
- **Root-Cause Intelligence**: Groups recurring complaints into suspected root-cause clusters with evidence levels, affected locations, and admin verification (`Suspected Root Cause` vs `Verified Root Cause`).
- **AI Preventive Recommendations**: Actionable recommendations with Approve, Reject, and Mark as Implemented workflows persisted in SQLite.
- **Impact Monitoring**: Compares before/after complaint volumes, repeat rates, and department response times with administrator assessment logging.
- **Demo Data Controls**: Pre-seeded with 45 realistic demo complaints (clearly labeled `DEMO` vs `LIVE`) and a **Reset Demo** button that preserves genuine user-submitted complaints.

## Local Setup & Run

### 1. Backend (FastAPI + SQLite + Scikit-learn)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API Docs (Swagger): `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite + Tailwind)

```bash
cd frontend
npm install
npm run dev
```

Local Web App: `http://localhost:5173`
