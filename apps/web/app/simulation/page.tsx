"use client";

import { sectionClassName, PanelHeader, SkeletonBlock, Chip } from "@/lib/dashboard-utils";
import { useDashboardParams } from "@/lib/use-dashboard-params";
import { SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Insight, type Persona } from "@/lib/api";

type DashboardInsight = Insight & { persona: Persona };

export default function SimulationPage() {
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

  return (
    <div className="space-y-6">
      <section className={sectionClassName() + " p-5"}>
        <PanelHeader
          eyebrow="SIMULATION"
          title="Decision Levers"
          description="The MVP does not expose a separate simulation API, so this section surfaces the real action set as the available lever space."
          icon={<SlidersHorizontal className="h-5 w-5" />}
        />
        {insight.abstention ? (
          <div className="rounded-xl border border-amber-400/15 bg-amber-500/10 p-5 text-amber-50">
            <p className="font-semibold">Simulation unavailable</p>
            <p className="text-sm mt-2">{insight.abstention.message}</p>
          </div>
        ) : insight.actions.length ? (
          <div className="space-y-3">
            {insight.actions.map((action) => (
              <div key={action.action_id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip className="border-white/10 bg-white/5 text-slate-200">{action.driver_label}</Chip>
                  <Chip className="border-white/10 bg-white/5 text-slate-200">{action.lever}</Chip>
                  <Chip className="border-white/10 bg-white/5 text-slate-200">{action.owner}</Chip>
                </div>
                <p className="mt-3 text-sm leading-6 text-white">{action.action}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-300">
                  <Chip className="border-white/10 bg-white/5 text-slate-200">Expected impact: {action.expected_impact}</Chip>
                  <Chip className="border-white/10 bg-white/5 text-slate-200">Confidence: {Math.round(action.confidence * 100)}%</Chip>
                  <Chip className="border-white/10 bg-white/5 text-slate-200">Priority: {action.priority}</Chip>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
            No action candidates were returned for this scenario.
          </div>
        )}
      </section>
    </div>
  );
}
