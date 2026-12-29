import { useEffect, useRef, useState } from 'react';
import { Activity, AlertTriangle, Cpu, Menu, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { NavItem, SystemTelemetry } from '@/src/types/navigation';

type StatusPanel = 'sandbox' | 'proxy' | 'budget' | null;

interface HeaderProps {
  currentItem: NavItem;
  telemetry: SystemTelemetry;
  onUpdateBudgetLimit: (nextLimit: number) => void;
  onToggleProxy: () => void;
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
}

export function Header({
  currentItem,
  telemetry,
  onUpdateBudgetLimit,
  onToggleProxy,
  onOpenMobileMenu,
  onOpenCommandPalette,
}: HeaderProps) {
  const [openPanel, setOpenPanel] = useState<StatusPanel>(null);
  const panelContainerRef = useRef<HTMLDivElement>(null);

  const budgetPercent = Math.min(
    100,
    Math.round((telemetry.llmBudgetUsedUsd / Math.max(1, telemetry.llmBudgetLimitUsd)) * 100),
  );

  const budgetState =
    budgetPercent >= 90
      ? { label: 'Critical', barClass: 'bg-scope-out', textClass: 'text-scope-out-text' }
      : budgetPercent >= 75
        ? { label: 'Warning', barClass: 'bg-approval-pending', textClass: 'text-approval-text' }
        : { label: 'Nominal', barClass: 'bg-accent-ai', textClass: 'text-accent-ai-text' };

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        panelContainerRef.current &&
        !panelContainerRef.current.contains(event.target as Node)
      ) {
        setOpenPanel(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenPanel(null);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const togglePanel = (panel: Exclude<StatusPanel, null>) => {
    setOpenPanel((prev) => (prev === panel ? null : panel));
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-700/50 bg-slate-900/80 px-4 backdrop-blur-md md:px-6">
      {/* Left zone: Mobile drawer toggle + contextual breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Deschide meniul de navigație"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm whitespace-nowrap">
          <span className="hidden text-ink-muted sm:inline">SSociety</span>
          <span className="hidden text-ink-muted sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-ink-primary truncate">
            {currentItem.label}
          </span>
        </nav>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Deschide Command Palette (Ctrl+K sau Cmd+K)"
          className="ml-1 inline-flex h-8 shrink-0 items-center gap-2 rounded-md border border-slate-700/60 bg-slate-950/60 px-2.5 text-xs text-ink-muted transition-all duration-200 hover:border-blue-500/40 hover:bg-slate-800/70 hover:text-ink-primary hover:shadow-md hover:shadow-blue-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai sm:ml-2"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline whitespace-nowrap">Comenzi...</span>
          <kbd className="hidden rounded border border-slate-700/70 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-secondary sm:inline-block">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right zone: 3 requested real-time status indicators (unboxed, hairline separated) */}
      <div ref={panelContainerRef} className="relative flex shrink-0 items-center gap-2 sm:gap-4">
        {/* 1. Sandbox: Enforced */}
        <button
          type="button"
          onClick={() => togglePanel('sandbox')}
          aria-expanded={openPanel === 'sandbox'}
          className={[
            'inline-flex h-10 items-center gap-2 rounded-md border px-2.5 text-xs transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
            telemetry.sandboxEnforced
              ? openPanel === 'sandbox'
                ? 'border-emerald-500/45 bg-slate-800/85 shadow-md shadow-emerald-500/20'
                : 'border-transparent hover:border-emerald-500/35 hover:bg-slate-800/60 hover:shadow-md hover:shadow-emerald-500/20'
              : openPanel === 'sandbox'
                ? 'border-red-500/45 bg-slate-800/85 shadow-md shadow-red-500/20'
                : 'border-transparent hover:border-red-500/35 hover:bg-slate-800/60 hover:shadow-md hover:shadow-red-500/20',
          ].join(' ')}
        >
          {telemetry.sandboxEnforced ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-scope-in-text" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0 text-scope-out-text" />
          )}
          <span className="hidden text-ink-secondary xl:inline">Sandbox:</span>
          <span
            className={[
              'font-medium',
              telemetry.sandboxEnforced ? 'text-scope-in-text' : 'text-scope-out-text',
            ].join(' ')}
          >
            <span className="xl:hidden">Sandbox </span>
            {telemetry.sandboxEnforced ? 'Enforced' : 'Alert'}
          </span>
        </button>

        <span className="hidden h-4 w-px bg-border-subtle md:block" aria-hidden="true" />

        {/* 2. Recording Proxy: Active */}
        <button
          type="button"
          onClick={() => togglePanel('proxy')}
          aria-expanded={openPanel === 'proxy'}
          className={[
            'hidden h-10 items-center gap-2 rounded-md border px-2.5 text-xs transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai md:inline-flex',
            telemetry.proxyActive
              ? openPanel === 'proxy'
                ? 'border-emerald-500/45 bg-slate-800/85 shadow-md shadow-emerald-500/20'
                : 'border-transparent hover:border-emerald-500/35 hover:bg-slate-800/60 hover:shadow-md hover:shadow-emerald-500/20'
              : openPanel === 'proxy'
                ? 'border-yellow-500/45 bg-slate-800/85 shadow-md shadow-yellow-500/20'
                : 'border-transparent hover:border-yellow-500/35 hover:bg-slate-800/60 hover:shadow-md hover:shadow-yellow-500/20',
          ].join(' ')}
        >
          {telemetry.proxyActive ? (
            <Activity className="h-4 w-4 shrink-0 text-scope-in-text" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-approval-text" />
          )}
          <span className="hidden text-ink-secondary xl:inline">Recording Proxy:</span>
          <span
            className={[
              'font-medium',
              telemetry.proxyActive ? 'text-scope-in-text' : 'text-approval-text',
            ].join(' ')}
          >
            <span className="xl:hidden">Proxy </span>
            {telemetry.proxyActive ? 'Active' : 'Paused'}
          </span>
        </button>

        <span className="hidden h-4 w-px bg-border-subtle sm:block" aria-hidden="true" />

        {/* 3. LLM Budget progress bar */}
        <button
          type="button"
          onClick={() => togglePanel('budget')}
          aria-expanded={openPanel === 'budget'}
          aria-label={`LLM Budget: $${telemetry.llmBudgetUsedUsd.toFixed(0)} din $${telemetry.llmBudgetLimitUsd.toFixed(0)} (${budgetPercent}%)`}
          className={[
            'inline-flex h-10 items-center gap-2.5 rounded-md border px-2.5 text-xs transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
            openPanel === 'budget'
              ? 'border-blue-500/45 bg-slate-800/85 shadow-md shadow-blue-500/20'
              : 'border-transparent hover:border-blue-500/35 hover:bg-slate-800/60 hover:shadow-md hover:shadow-blue-500/20',
          ].join(' ')}
        >
          <Cpu className={`h-4 w-4 shrink-0 ${budgetState.textClass}`} />
          <span className="hidden text-ink-secondary sm:inline">LLM Budget</span>

          <span
            className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-surface-hover sm:block lg:w-24"
            role="progressbar"
            aria-valuenow={budgetPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span
              className={`block h-full transition-opacity duration-150 ${budgetState.barClass}`}
              style={{ width: `${budgetPercent}%` }}
            />
          </span>

          <span className="font-mono font-medium tabular-nums text-ink-primary">
            ${telemetry.llmBudgetUsedUsd.toFixed(0)}/${telemetry.llmBudgetLimitUsd.toFixed(0)}
          </span>
        </button>

        {/* Contextual Popover Panels */}
        {openPanel === 'sandbox' && (
          <div
            role="dialog"
            aria-label="Detalii Sandbox"
            className="animate-panel-enter absolute right-0 top-[calc(100%+8px)] w-80 rounded-lg border border-slate-700/60 bg-slate-900/90 p-4 text-xs shadow-xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-subtle">
              <span className="font-display text-sm font-semibold text-ink-primary">
                Sandbox Isolation
              </span>
              <span className="font-medium text-scope-in-text">Enforced</span>
            </div>
            <dl className="mt-3 space-y-2.5">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Runtime profile</dt>
                <dd className="font-mono text-ink-primary">{telemetry.sandboxProfile}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Egress policy</dt>
                <dd className="text-right text-ink-primary">{telemetry.sandboxNetworkPolicy}</dd>
              </div>
            </dl>
            <p className="mt-3 pt-3 border-t border-border-subtle text-ink-secondary leading-relaxed">
              Execuția uneltelor este izolată strict pe țintele declarate In-Scope.
            </p>
          </div>
        )}

        {openPanel === 'proxy' && (
          <div
            role="dialog"
            aria-label="Detalii Recording Proxy"
            className="animate-panel-enter absolute right-0 top-[calc(100%+8px)] w-80 rounded-lg border border-slate-700/60 bg-slate-900/90 p-4 text-xs shadow-xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-subtle">
              <span className="font-display text-sm font-semibold text-ink-primary">
                Recording Proxy
              </span>
              <span className={telemetry.proxyActive ? 'font-medium text-scope-in-text' : 'font-medium text-approval-text'}>
                {telemetry.proxyActive ? 'Active' : 'Paused'}
              </span>
            </div>
            <dl className="mt-3 space-y-2.5">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Listen address</dt>
                <dd className="font-mono tabular-nums text-ink-primary">{telemetry.proxyListenAddr}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Captured exchanges</dt>
                <dd className="font-mono tabular-nums text-ink-primary">
                  {telemetry.proxyCapturedRequests.toLocaleString('ro-RO')}
                </dd>
              </div>
            </dl>
            <div className="mt-4 pt-3 border-t border-border-subtle">
              <button
                type="button"
                onClick={onToggleProxy}
                className="w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
              >
                {telemetry.proxyActive ? 'Pause Capture' : 'Resume Capture'}
              </button>
            </div>
          </div>
        )}

        {openPanel === 'budget' && (
          <div
            role="dialog"
            aria-label="Control buget LLM"
            className="animate-panel-enter absolute right-0 top-[calc(100%+8px)] w-80 rounded-lg border border-slate-700/60 bg-slate-900/90 p-4 text-xs shadow-xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-subtle">
              <span className="font-display text-sm font-semibold text-ink-primary">
                LLM Budget Guardrail
              </span>
              <span className={`font-medium ${budgetState.textClass}`}>
                {budgetState.label} · {budgetPercent}%
              </span>
            </div>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Consumed</dt>
                <dd className="font-mono tabular-nums text-ink-primary">
                  ${telemetry.llmBudgetUsedUsd.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Hard cap</dt>
                <dd className="font-mono tabular-nums text-ink-primary">
                  ${telemetry.llmBudgetLimitUsd.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Model profile</dt>
                <dd className="font-mono text-ink-secondary">{telemetry.llmModel}</dd>
              </div>
            </dl>
            <div className="mt-4 space-y-2 pt-3 border-t border-border-subtle">
              <label
                htmlFor="llm-budget-cap-slider"
                className="flex justify-between text-ink-secondary"
              >
                <span>Adjust session limit</span>
                <span className="font-mono tabular-nums text-ink-primary">
                  ${telemetry.llmBudgetLimitUsd}
                </span>
              </label>
              <input
                id="llm-budget-cap-slider"
                type="range"
                min={25}
                max={200}
                step={5}
                value={telemetry.llmBudgetLimitUsd}
                onChange={(event) => onUpdateBudgetLimit(Number(event.target.value))}
                className="w-full accent-accent-ai cursor-pointer"
              />
              <p className="text-ink-muted leading-relaxed">
                Pragurile de alertă schimbă automat culoarea barei la ≥75% (Warning) și ≥90% (Critical).
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
