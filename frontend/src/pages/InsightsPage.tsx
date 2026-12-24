import { BarChart3, Globe, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { INSIGHTS_DATA } from '@/data/mockCivicData';
import { Badge, Card } from '@/components/ui';

export function InsightsPage() {
  const { t } = useApp();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.insights}</h1>
          <p className="text-sm text-[var(--muted)]">
            Admin &amp; research snapshot showing multilingual demand and document rejection patterns.
          </p>
        </div>
        <Badge tone="navy">
          <BarChart3 className="h-3 w-3" />
          Research sample
        </Badge>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {INSIGHTS_DATA.kpis.map((kpi) => (
          <Card key={kpi.label} className="space-y-1.5">
            <div className="text-xs text-[var(--muted)]">{kpi.label}</div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-bold text-[var(--text)] tabular-nums">
                {kpi.value}
              </span>
              <Badge tone="success">{kpi.delta}</Badge>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Language Demand */}
        <Card className="space-y-4">
          <h2 className="font-display text-sm font-bold flex items-center gap-2">
            <Globe className="h-4 w-4 text-[var(--brand-teal)]" />
            Demand across Sarvam AI languages
          </h2>
          <div className="space-y-3">
            {INSIGHTS_DATA.languageDemand.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text)]">{item.label}</span>
                  <span className="text-[var(--muted)] tabular-nums">{item.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--brand-teal)]"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* DocScan Failure Breakdown */}
        <Card className="space-y-4">
          <h2 className="font-display text-sm font-bold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--brand-navy)] dark:text-[#93c5fd]" />
            Top document rejection causes caught locally
          </h2>
          <div className="space-y-3">
            {INSIGHTS_DATA.docFailureReasons.map((item) => (
              <div key={item.reason} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text)]">{item.reason}</span>
                  <span className="text-[var(--muted)] tabular-nums">{item.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--brand-navy)]"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
