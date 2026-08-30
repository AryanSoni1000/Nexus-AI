# NEXUS.ai

KPI intelligence-to-action engine, built for the Accenture Innovation Challenge 2026 (Track 3 — BusinessIntelligence.ai).

Dashboards tell you a KPI moved. They don't tell you why, how confident you should be in that "why," or what to do about it. NEXUS.ai sits on top of a small warehouse of sales/inventory/support data and answers those three questions end to end: detect a material movement, rank candidate drivers with actual statistics (correlation, decomposition — no LLM guessing), ground the ranking in traceable evidence, score confidence, and either recommend a persona-specific action or abstain when the evidence doesn't support a confident call.

## What's actually here

- **7 KPI semantic contracts** (`packages/contracts/kpis/*.yaml`) — definition, SQL template, materiality threshold, freshness SLA, lineage, and per-persona access rules for each KPI. No PyYAML dependency; there's a small hand-rolled parser in `packages/contracts/loader.py` since the contract format doesn't need anything fancier.
- **A single analytics engine** (`packages/analytics/engine.py`) — KPI computation, driver decomposition/correlation, evidence retrieval, confidence scoring, abstention rules, and the action library all live here. The `packages/analytics/{detect,explain,ground,...}/` folders are placeholders for a future split; right now everything's in one module because that's what a Phase 1 MVP needed.
- **Role-based access** (`packages/analytics/rbac.py`) — KPI visibility and field masking are driven by each contract's `access.personas` list, not hardcoded per-role logic. `supply_chain_manager` loses `marketing_spend` and per-SKU margin/cost figures; every view is written to an audit log.
- **Deterministic simulation** (`/api/simulate`) — apply a delta-multiplier to one or more action levers and see projected KPI recovery, cost, and time-to-effect. No LLM arithmetic; the response includes the assumptions it used so you can see exactly what math ran.
- **Runtime telemetry** (`/api/telemetry/summary`) — request latency (p50/p95), per-pipeline-stage timing, and LLM call/token/cost tracking (with an honest `used_fallback` flag when no `LLM_API_KEY` is set).
- **Feedback → confidence adjustment** — marking an action "not helpful" a few times nudges its confidence down (bounded, persisted, visible via `/api/actions/learned-adjustments`). This is a small rule-based nudge, not a model — it exists so a repeatedly-overridden recommendation stops looking high-confidence, not to claim causal discovery.

## Scenarios

- `revenue_decline` — multi-factor movement (volume + inventory + support all move together)
- `sparse_history` — a newly launched SKU with under 30 days of data; engine abstains
- `contradictory` — two plausible explanations within 5pp of each other; engine surfaces both and abstains rather than picking one
- `role_based_access` — same underlying numbers as `revenue_decline`, used to demonstrate field masking and KPI hiding across personas (`cfo`, `supply_chain_manager`, `analyst`, `admin`)

## Known limitations

Being upfront about what's *not* here, rather than letting a demo imply otherwise:

- Feedback adjusts action confidence; it does not retrain driver weights or discover new causal relationships.
- Data lives in a single DuckDB file, reloaded from CSV on most requests — fine for a prototype's data volume, not how this would run against a real warehouse.
- Differentiated source cadences (T+1 sales, hourly inventory, weekly marketing) are documented and modeled in `SOURCE_CADENCE`, but the underlying seed CSVs are all daily-grain — the cadence metadata is illustrative, not derived from genuinely multi-grain raw data.
- `marketing_spend` and `on_time_delivery` have full contracts but rely on synthetic dimension/fact data generated in `packages/analytics/ingest/foundation.py`, not a fourth real source file.

## Running it

Backend:
```bash
pip install -r requirements.txt
uvicorn apps.api.main:app --reload
```

Frontend:
```bash
cd apps/web
npm install
npm run dev
```

Tests:
```bash
pytest tests/unit -q
```

See `DEPLOYMENT.md` for a full local/Docker/Render walkthrough, or `DEPLOYMENT_QUICK_START.md` for the short version.

## Architecture

`docs/ARCHITECTURE.md` has the full data flow and phased design. `.kiro/specs/phase-1-data-foundation.md` is the original spec this was built against — some of it (conformed dimensions, lineage, freshness/DQ checks) is implemented in `packages/analytics/ingest/foundation.py`; the rest is intentionally out of scope for Phase 1.
