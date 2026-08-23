"""MVP smoke tests — runs against generated seed data."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))

import pytest
from fastapi.testclient import TestClient
from apps.api.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_kpis_returns_five():
    r = client.get("/api/kpis?scenario=revenue_decline")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 5
    ids = {k["kpi_id"] for k in data}
    assert "revenue" in ids
    assert "inventory_availability" in ids


def test_revenue_decline_is_negative():
    r = client.get("/api/kpis?scenario=revenue_decline")
    assert r.status_code == 200
    rev = next(k for k in r.json() if k["kpi_id"] == "revenue")
    assert rev["delta_pct"] < 0, f"Expected revenue decline, got {rev['delta_pct']}"
    assert rev["delta_pct"] > -20, f"Decline too large: {rev['delta_pct']}"


def test_insight_current():
    r = client.get("/api/insights/current?scenario=revenue_decline&persona=cfo")
    assert r.status_code == 200
    data = r.json()
    assert "insight_id" in data
    assert "drivers" in data
    assert len(data["drivers"]) >= 2
    assert "confidence" in data
    assert 0 < data["confidence"]["overall"] <= 1.0


def test_cfo_and_scm_get_different_actions():
    r_cfo = client.get("/api/actions?scenario=revenue_decline&persona=cfo")
    r_scm = client.get("/api/actions?scenario=revenue_decline&persona=supply_chain_manager")
    assert r_cfo.status_code == 200
    assert r_scm.status_code == 200
    cfo_ids = {a["action_id"] for a in r_cfo.json()["actions"]}
    scm_ids = {a["action_id"] for a in r_scm.json()["actions"]}
    assert cfo_ids != scm_ids, "CFO and SCM should get different action sets"


def test_sparse_history_abstains():
    r = client.get("/api/insights/current?scenario=sparse_history&persona=cfo")
    assert r.status_code == 200
    data = r.json()
    assert data["abstention"] is not None
    assert data["abstention"]["reason"] == "abstain_sparse_history"


def test_contradictory_abstains():
    r = client.get("/api/insights/current?scenario=contradictory&persona=cfo")
    assert r.status_code == 200
    data = r.json()
    assert data["abstention"] is not None
    assert data["abstention"]["reason"] == "abstain_contradictory"
    assert len(data["abstention"]["competing_hypotheses"]) == 2


def test_evidence_endpoint():
    # get insight id first
    r = client.get("/api/insights/current?scenario=revenue_decline&persona=cfo")
    iid = r.json()["insight_id"]
    r2 = client.get(f"/api/insights/{iid}/evidence?scenario=revenue_decline&persona=cfo")
    assert r2.status_code == 200
    assert "evidence" in r2.json()
    assert len(r2.json()["evidence"]) > 0


def test_feedback_stored():
    r = client.post("/api/feedback", json={
        "insight_id": "test-id",
        "persona":    "cfo",
        "rating":     "helpful",
        "comment":    "Good insight",
        "action_taken": "act_inv_realloc",
    })
    assert r.status_code == 200
    assert r.json()["status"] == "recorded"


def test_timeseries_returns_data():
    r = client.get("/api/kpis/revenue/timeseries?days=30")
    assert r.status_code == 200
    data = r.json()
    assert len(data) > 20
    assert all("date" in p and "value" in p for p in data)
