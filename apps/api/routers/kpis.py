"""KPI endpoints."""
from fastapi import APIRouter, Query
from packages.analytics.engine import get_kpi_timeseries, get_conn, load_data, compute_kpis, SCENARIOS

router = APIRouter(prefix="/api", tags=["kpis"])

KPI_META = [
    {"kpi_id": "revenue",               "name": "Revenue",               "unit": "usd",   "direction": "higher_is_better"},
    {"kpi_id": "units_sold",            "name": "Units Sold",             "unit": "units", "direction": "higher_is_better"},
    {"kpi_id": "average_selling_price", "name": "Avg Selling Price",      "unit": "usd",   "direction": "higher_is_better"},
    {"kpi_id": "inventory_availability","name": "Inventory Availability", "unit": "pct",   "direction": "higher_is_better"},
    {"kpi_id": "customer_complaints",   "name": "Customer Complaints",    "unit": "rate",  "direction": "lower_is_better"},
]


@router.get("/kpis")
def list_kpis(
    scenario: str = Query("revenue_decline"),
):
    cfg = SCENARIOS.get(scenario, SCENARIOS["revenue_decline"])
    conn = get_conn()
    load_data(conn)
    values = compute_kpis(conn, cfg["current_start"], cfg["current_end"],
                          cfg["prior_start"], cfg["prior_end"])
    conn.close()
    # merge metadata
    val_map = {v["kpi_id"]: v for v in values}
    return [
        {**m, **val_map.get(m["kpi_id"], {})}
        for m in KPI_META
    ]


@router.get("/kpis/{kpi_id}/timeseries")
def kpi_timeseries(kpi_id: str, days: int = Query(90)):
    return get_kpi_timeseries(kpi_id, days)
