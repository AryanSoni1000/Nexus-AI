# NEXUS.ai

**Enterprise KPI Intelligence-to-Action Engine**

NEXUS.ai is a modular monolith that ingests heterogeneous business data, computes KPIs deterministically, detects material movements, attributes drivers with statistics and ML, grounds findings in traceable evidence, and recommends persona-specific actions. The LLM is used only for narrative synthesis — never as the source of quantitative truth.

Built for the Accenture Innovation Challenge 2026 using a simulated NovaMart e-commerce scenario.

## Architecture Overview

```
Next.js (apps/web)  →  FastAPI (apps/api)  →  Python analytics (packages/analytics)
                              ↓
                    DuckDB (analytics) + PostgreSQL (application state)
```

Pipeline flow: **SIGNAL → DETECT → EXPLAIN → GROUND → DECIDE → SIMULATE → LEARN**

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design.

## Prerequisites

- Node.js 20+
- Python 3.11+
- Docker & Docker Compose
- Git

## Local Setup

### 1. Clone and configure environment

```bash
cp .env.example .env
```

### 2. Python backend

```bash
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -e ".[dev]"
```

### 3. Frontend

```bash
cd apps/web
npm install
cd ../..
```

### 4. PostgreSQL

```bash
docker compose up -d
```

Verify Postgres is healthy:

```bash
docker compose ps
```

## How to Start

### PostgreSQL

```bash
docker compose up -d
```

### Backend (FastAPI)

From the repository root with the virtual environment activated:

```bash
uvicorn apps.api.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend (Next.js)

```bash
cd apps/web
npm run dev
```

Open http://localhost:3000

## Health Check

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "nexus-api"
}
```

## Run Tests

```bash
pytest tests/unit -v
```

## Project Structure

```
nexus-ai/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # FastAPI backend
├── packages/
│   ├── analytics/    # Internal analytics modules
│   ├── contracts/    # KPI semantic contracts
│   ├── llm/          # LLM adapter (Phase 4+)
│   └── db/           # Database connectors
├── data/             # Seeds and scenario configs
├── scripts/          # Utility scripts
├── tests/            # Unit, integration, golden tests
└── docs/             # Architecture documentation
```

## Current Phase

**Phase 0** — Monorepo scaffold and local development foundation. No business analytics yet.
