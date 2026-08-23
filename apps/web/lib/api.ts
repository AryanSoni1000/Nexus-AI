const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Persona = "cfo" | "supply_chain_manager";
export type Scenario = "revenue_decline" | "sparse_history" | "contradictory";

export interface KPI {
  kpi_id: string;
  name: string;
  unit: string;
  direction: string;
  current: number;
  prior: number;
  delta: number;
  delta_pct: number;
  period: string;
  prior_period: string;
}

export interface Driver {
  driver_id: string;
  label: string;
  method: string;
  effect_usd?: number;
  contribution_pct: number;
  direction: string;
  confidence: number;
  correlation?: number;
  p_value?: number;
  kpi_delta_pct?: number;
}

export interface Evidence {
  ev_id: string;
  type: string;
  source: string;
  finding: string;
  value: number;
  method: string;
  timestamp: string;
}

export interface Action {
  action_id: string;
  lever: string;
  action: string;
  owner: string;
  expected_impact: string;
  confidence: number;
  priority: string;
  driver_id: string;
  driver_label: string;
}

export interface FeedbackRecord {
  id: string;
  insight_id: string;
  persona: string;
  rating: string;
  comment: string;
  action_taken: string;
  created_at: string;
}

export interface Confidence {
  overall: number;
  bucket: string;
  components: {
    data_quality: number;
    freshness: number;
    stat_strength: number;
    evidence_coverage: number;
  };
}

export interface Hypothesis {
  hypothesis: string;
  support_pct: number;
  contradiction: string;
}

export interface Abstention {
  verdict: string;
  reason: string;
  message: string;
  data_days?: number;
  competing_hypotheses?: Hypothesis[];
}

export interface Signal {
  kpi_id: string;
  delta_pct: number;
  z_score: number | null;
  material: boolean;
  is_adverse: boolean;
  severity: string;
}

export interface Insight {
  insight_id: string;
  scenario: string;
  scenario_label: string;
  persona: string;
  period: { current_start: string; current_end: string; prior_start: string; prior_end: string };
  kpis: KPI[];
  signals: Signal[];
  drivers: Driver[];
  evidence: Evidence[];
  confidence: Confidence;
  abstention: Abstention | null;
  actions: Action[];
  narrative: string;
  generated_at: string;
}

export interface TimePoint {
  date: string;
  value: number;
}

async function get<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { 
    cache: "no-store",
    headers: { 'Accept': 'application/json' },
    ...init 
  });
  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error');
    throw new Error(`API ${path} -> ${res.status}: ${text}`);
  }
  return res.json();
}

async function post<T>(path: string, body: unknown, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify(body),
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error');
    throw new Error(`API POST ${path} -> ${res.status}: ${text}`);
  }
  return res.json();
}

export const api = {
  kpis:       (scenario: Scenario, init?: RequestInit) => get<KPI[]>(`/api/kpis?scenario=${scenario}`, init),
  timeseries: (kpi_id: string, days = 90, init?: RequestInit) => get<TimePoint[]>(`/api/kpis/${kpi_id}/timeseries?days=${days}`, init),
  insight:    (scenario: Scenario, persona: Persona, init?: RequestInit) =>
    get<Insight>(`/api/insights/current?scenario=${scenario}&persona=${persona}`, init),
  insightById:(id: string, scenario: Scenario, persona: Persona, init?: RequestInit) =>
    get<Insight>(`/api/insights/${id}?scenario=${scenario}&persona=${persona}`, init),
  actions:    (scenario: Scenario, persona: Persona, init?: RequestInit) =>
    get<{ actions: Action[]; abstention: Abstention | null }>(`/api/actions?scenario=${scenario}&persona=${persona}`, init),
  feedbackList: (init?: RequestInit) => get<FeedbackRecord[]>(`/api/feedback`, init),
  feedback:   (body: { insight_id: string; persona: string; rating: string; comment?: string; action_taken?: string }, init?: RequestInit) =>
    post(`/api/feedback`, body, init),
  health:     (init?: RequestInit) => get<{ status: string }>("/health", init),
};
