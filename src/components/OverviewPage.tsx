import { useEffect, useState } from 'react';
import { ArrowUpRight, Bot, Cpu, GlobeLock, ShieldAlert } from 'lucide-react';
import { ActivityFeed } from '@/src/components/ActivityFeed';
import { CoverageGraph } from '@/src/components/CoverageGraph';
import { KpiCardSkeleton } from '@/src/components/Skeleton';
import { MOCK_ACTIVITY_EVENTS } from '@/src/lib/mock-data';
import { fetchActivityEvents } from '@/src/lib/api';
import { simulateNetworkDelay } from '@/src/lib/utils';
import type { RouteId, SystemTelemetry } from '@/src/types/navigation';

interface OverviewPageProps {
  telemetry: SystemTelemetry;
  onNavigate: (route: RouteId) => void;
  liveEvents?: ActivityEvent[];
}

export function OverviewPage({ telemetry, onNavigate, liveEvents }: OverviewPageProps) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    simulateNetworkDelay(800).then(() => {
      if (active) setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const remainingUsd = Math.max(0, telemetry.llmBudgetLimitUsd - telemetry.llmBudgetUsedUsd);
  const usedPercent = Math.min(
    100,
    Math.round((telemetry.llmBudgetUsedUsd / Math.max(1, telemetry.llmBudgetLimitUsd)) * 100),
  );
  const remainingPercent = Math.max(0, 100 - usedPercent);
  // Rough conversion for operator readability alongside dollar budget cap
  const estimatedTokensRemainingK = Math.round(remainingUsd * 18.5);

  const tokenStatus =
    usedPercent >= 90
      ? { label: 'Critical', textClass: 'text-scope-out-text', barClass: 'bg-scope-out' }
      : usedPercent >= 75
        ? { label: 'Warning', textClass: 'text-approval-text', barClass: 'bg-approval-pending' }
        : { label: 'Nominal', textClass: 'text-accent-ai-text', barClass: 'bg-accent-ai' };

  const scopeCoveragePercent = telemetry.scopeEndpointsTested && telemetry.scopeEndpointsTotal
    ? (telemetry.scopeEndpointsTested / telemetry.scopeEndpointsTotal) * 100
    : 78.4;
  const scopeTested = telemetry.scopeEndpointsTested ?? 31;
  const scopeTotal = telemetry.scopeEndpointsTotal ?? 40;
  const activeTasks = telemetry.activeTasks ?? 14;
  const verifiedFindings = telemetry.verifiedFindings ?? 7;
  const criticalFindings = telemetry.criticalFindings ?? 2;

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
            Command Center
          </h1>
          <p className="text-sm text-ink-secondary">
            Monitorizare în timp real pentru sesiunea activă de testare autonomă.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-muted whitespace-nowrap">
          <span>Sesiune:</span>
          <span className="font-mono text-ink-primary">api.corp.internal</span>
          <span aria-hidden="true">·</span>
          <span className="text-scope-in-text font-medium">In-Scope</span>
        </div>
      </div>

      {/* Top Row: 4 Semantic KPI Cards (800ms Skeleton Loader fallback before mock hydration) */}
      <section aria-label="Indicatori cheie de performanță" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          <>
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
          </>
        ) : (
        <>
        {/* KPI 1: Task-uri Active (AI Blue) */}
        <button
          type="button"
          onClick={() => onNavigate('agents')}
          className="group flex flex-col justify-between gap-4 rounded-lg border border-slate-700/50 bg-slate-900/80 p-5 text-left backdrop-blur-md transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] active:scale-95 hover:border-blue-400/60 hover:bg-slate-900/95 hover:shadow-lg hover:shadow-blue-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-secondary">Task-uri Active</span>
            <Bot className="h-4 w-4 shrink-0 text-accent-ai-text" strokeWidth={1.9} />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-ink-primary">
              {activeTasks}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-ai-text">
              AI Processing
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            3 recon <span aria-hidden="true">·</span> 6 scan <span aria-hidden="true">·</span> 5 validare
          </p>
        </button>

        {/* KPI 2: Findings Verificate (Critical Red) */}
        <button
          type="button"
          onClick={() => onNavigate('findings')}
          className="group flex flex-col justify-between gap-4 rounded-lg border border-slate-700/50 bg-slate-900/80 p-5 text-left backdrop-blur-md transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] active:scale-95 hover:border-red-400/60 hover:bg-slate-900/95 hover:shadow-lg hover:shadow-red-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-secondary">Findings Verificate</span>
            <ShieldAlert className="h-4 w-4 shrink-0 text-scope-out-text" strokeWidth={1.9} />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-ink-primary">
              {verifiedFindings}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-scope-out-text">
              {criticalFindings} Critical
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            2 critical <span aria-hidden="true">·</span> 3 high <span aria-hidden="true">·</span> 2 medium
          </p>
        </button>

        {/* KPI 3: Acoperire Scope (%) (In-Scope Green) */}
        <button
          type="button"
          onClick={() => onNavigate('scope')}
          className="group flex flex-col justify-between gap-4 rounded-lg border border-slate-700/50 bg-slate-900/80 p-5 text-left backdrop-blur-md transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] active:scale-95 hover:border-emerald-400/60 hover:bg-slate-900/95 hover:shadow-lg hover:shadow-emerald-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-secondary">Acoperire Scope (%)</span>
            <GlobeLock className="h-4 w-4 shrink-0 text-scope-in-text" strokeWidth={1.9} />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-ink-primary">
                {scopeCoveragePercent.toFixed(1)}%
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-scope-in-text">
                In-Scope
                <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                className="h-full bg-scope-in"
                style={{ width: `${scopeCoveragePercent}%` }}
              />
            </div>
          </div>
          <p className="text-xs text-ink-muted tabular-nums">
            {scopeTested} / {scopeTotal} endpoint-uri autorizate
          </p>
        </button>

        {/* KPI 4: Consum Token Rămas (Synced with Header LLM Budget) */}
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className={[
            'group flex flex-col justify-between gap-4 rounded-lg border border-slate-700/50 bg-slate-900/80 p-5 text-left backdrop-blur-md transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] active:scale-95 hover:bg-slate-900/95 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
            usedPercent >= 90
              ? 'hover:border-red-400/60 hover:shadow-red-500/25'
              : usedPercent >= 75
                ? 'hover:border-yellow-400/60 hover:shadow-yellow-500/25'
                : 'hover:border-blue-400/60 hover:shadow-blue-500/25',
          ].join(' ')}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-secondary">Consum Token Rămas</span>
            <Cpu className={`h-4 w-4 shrink-0 ${tokenStatus.textClass}`} strokeWidth={1.9} />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-ink-primary">
                {remainingPercent}%
              </span>
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${tokenStatus.textClass}`}>
                {tokenStatus.label}
                <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                className={`h-full ${tokenStatus.barClass}`}
                style={{ width: `${remainingPercent}%` }}
              />
            </div>
          </div>
          <p className="text-xs text-ink-muted font-mono tabular-nums">
            ~{estimatedTokensRemainingK.toLocaleString('ro-RO')}k tok · ${remainingUsd.toFixed(0)} rămas
          </p>
        </button>
        </>
        )}
      </section>

      {/* Main Split: Left Coverage Graph placeholder, Right Recent Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 xl:col-span-8">
          <CoverageGraph />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <ActivityFeed
            events={liveEvents && liveEvents.length > 0 ? liveEvents : MOCK_ACTIVITY_EVENTS}
            onNavigate={onNavigate}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
}
