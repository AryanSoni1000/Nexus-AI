"use client";

import { sectionClassName, PanelHeader, SkeletonBlock, confidenceTone } from "@/lib/dashboard-utils";
import { useDashboardParams } from "@/lib/use-dashboard-params";
import { HeartPulse } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Insight, type Persona } from "@/lib/api";
import { cn } from "@/lib/utils";

type DashboardInsight = Insight & { persona: Persona };

export default function DataQualityPage() {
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

  const tone = confidenceTone(insight.confidence.overall);

  return (
    <div className="space-y-6">
      <section className={sectionClassName() + " p-5"}>
        <PanelHeader
          eyebrow="DATA QUALITY"
          title="Source Health and Evidence Strength"
          description="This panel reflects the backend confidence components and the actual evidence footprint behind the recommendation."
          icon={<HeartPulse className="h-5 w-5" />}
        />
        <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-end gap-4">
              <div className={cn("flex h-24 w-24 items-center justify-center rounded-full border text-3xl font-semibold ring-1", tone.chip)}>
                {Math.round(insight.confidence.overall * 100)}%
              </div>
              <div>
                <p className="text-lg font-semibold text-white">Trust Signal</p>
                <p className="mt-1 text-sm leading-6 text-slate-300">Based on deterministic confidence fusion from the backend.</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm text-slate-300">
              <p className="rounded-xl border border-white/10 bg-slate-950/70 p-3">
                Data quality and freshness are surfaced directly from the confidence components.
              </p>
              <p className="rounded-xl border border-white/10 bg-slate-950/70 p-3">
                Evidence coverage reflects the share of the delta explained by top drivers.
              </p>
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
            {([
              ["data_quality", "Data Quality"],
              ["freshness", "Freshness"],
              ["stat_strength", "Statistical Strength"],
              ["evidence_coverage", "Evidence Coverage"],
            ] as const).map(([key, label]) => {
              const value = insight.confidence.components[key];
              return (
                <div key={key} className="mb-4 last:mb-0">
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-slate-300">{label}</span>
                    <span className="font-medium text-white">{Math.round(value * 100)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900/80">
                    <div className={cn("h-2 rounded-full", tone.bar)} style={{ width: `${(value * 100).toFixed(0)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
