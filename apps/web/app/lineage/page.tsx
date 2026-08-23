"use client";

import { sectionClassName, PanelHeader, SkeletonBlock, formatDateTime } from "@/lib/dashboard-utils";
import { useDashboardParams } from "@/lib/use-dashboard-params";
import { GitBranch } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Insight, type Persona } from "@/lib/api";

type DashboardInsight = Insight & { persona: Persona };

export default function LineagePage() {
  const { scenario, persona } = useDashboardParams();
  const [insight, setInsight] = useState<DashboardInsight | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      try {
        const result = await api.insight(scenario, persona, { signal: controller.signal });
        if (!cancelled) setInsight({ ...result, persona });
      } catch (err) {
        if (!cancelled) console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [scenario, persona]);

  if (loading) {
    return <SkeletonBlock className="h-96 w-full" />;
  }

  if (!insight) {
    return <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-5 text-rose-100">No insight data available</div>;
  }

  const sources = Array.from(new Set(insight.evidence.map((item) => item.source)));

  return (
    <div className="space-y-6">
      <section className={sectionClassName() + " p-5"}>
        <PanelHeader
          eyebrow="LINEAGE"
          title="Source Traceability"
          description="Evidence items point back to the actual source systems the backend used, keeping the investigation auditable."
          icon={<GitBranch className="h-5 w-5" />}
        />
        <div className="grid gap-3 xl:grid-cols-3">
          {sources.map((source) => (
            <div key={source} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm font-semibold text-white">{source.replace(/_/g, " ")}</p>
              <p className="mt-2 text-sm text-slate-300">
                Backed by evidence cards and current insight outputs from the backend.
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
          Generated at {formatDateTime(insight.generated_at)} for insight {insight.insight_id}.
        </div>
      </section>
    </div>
  );
}
