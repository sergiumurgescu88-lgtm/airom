import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Info,
  Pause,
  Play,
  Terminal,
  Zap,
} from 'lucide-react';
import { MOCK_EXECUTION_TASKS } from '@/src/lib/mock-data';
import type {
  CommandProtocol,
  ExecutionTask,
  PlannerStepStatus,
} from '@/src/data/taskExecutionData';

const STEP_STATUS_META: Record<
  PlannerStepStatus,
  { label: string; icon: typeof Circle; textClass: string }
> = {
  proven: {
    label: 'Proven',
    icon: CheckCircle2,
    textClass: 'text-scope-in-text',
  },
  'in-progress': {
    label: 'In Progress',
    icon: Clock,
    textClass: 'text-accent-ai-text',
  },
  pending: {
    label: 'Pending',
    icon: Circle,
    textClass: 'text-ink-muted',
  },
};

type LogFilter = 'all' | CommandProtocol;

export function TaskExecutionPage() {
  const [selectedTaskId, setSelectedTaskId] = useState<string>(MOCK_EXECUTION_TASKS[0].id);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [turboMode, setTurboMode] = useState<boolean>(false);
  const [showTurboTooltip, setShowTurboTooltip] = useState<boolean>(false);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState<LogFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const task: ExecutionTask = useMemo(
    () => MOCK_EXECUTION_TASKS.find((item) => item.id === selectedTaskId) ?? MOCK_EXECUTION_TASKS[0],
    [selectedTaskId],
  );

  const provenCount = task.steps.filter((s) => s.status === 'proven').length;
  const progressPercent = Math.round((provenCount / Math.max(1, task.steps.length)) * 100);

  const visibleLogs = useMemo(() => {
    return task.logs.filter((log) => {
      if (selectedStepId && log.stepId !== selectedStepId) return false;
      if (logFilter !== 'all' && log.protocol !== logFilter) return false;
      return true;
    });
  }, [task.logs, selectedStepId, logFilter]);

  const handleSelectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setSelectedStepId(null);
    setLogFilter('all');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1600);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-6 md:px-8 md:py-8">
      {/* Task Context Header + Route Task Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono text-ink-secondary">/tasks/{task.id}</span>
            <span aria-hidden="true">·</span>
            <span>{task.worker}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-ink-secondary">{task.target}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-scope-in-text">In-Scope</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
            {task.title}
          </h1>
        </div>

        {/* Task selector tabs simulating app/tasks/[id]/page.tsx */}
        <div
          role="tablist"
          aria-label="Selectează task activ"
          className="flex items-center gap-1 rounded-md border border-border-subtle bg-surface p-1 shrink-0 self-start lg:self-auto"
        >
          {MOCK_EXECUTION_TASKS.map((t) => {
            const active = t.id === task.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTask(t.id)}
                className={[
                  'rounded px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                  active
                    ? 'bg-surface-hover text-ink-primary'
                    : 'text-ink-muted hover:text-ink-primary',
                ].join(' ')}
              >
                {t.id}
              </button>
            );
          })}
        </div>
      </div>

      {/* Control Bar: Pause, Resume, Turbo Mode switch with tooltip */}
      <section
        aria-label="Controale execuție task"
        className="flex flex-col gap-4 rounded-lg border border-border-subtle bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Pause button */}
          <button
            type="button"
            onClick={() => setIsPaused(true)}
            disabled={isPaused}
            className={[
              'inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
              isPaused
                ? 'cursor-not-allowed border-border-subtle bg-surface-elevated text-ink-muted'
                : 'border-border-strong bg-surface-elevated text-ink-primary hover:bg-surface-hover',
            ].join(' ')}
          >
            <Pause className="h-3.5 w-3.5" />
            <span>Pause</span>
          </button>

          {/* Resume button */}
          <button
            type="button"
            onClick={() => setIsPaused(false)}
            disabled={!isPaused}
            className={[
              'inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
              !isPaused
                ? 'cursor-not-allowed border-border-subtle bg-surface-elevated text-ink-muted'
                : 'border-scope-in/50 bg-scope-in-soft/40 text-scope-in-text hover:bg-scope-in-soft/70',
            ].join(' ')}
          >
            <Play className="h-3.5 w-3.5" />
            <span>Resume</span>
          </button>

          <span className="hidden h-5 w-px bg-border-subtle sm:block" aria-hidden="true" />

          {/* Turbo Mode switch + accessible tooltip */}
          <div
            className="relative flex items-center gap-2.5"
            onMouseEnter={() => setShowTurboTooltip(true)}
            onMouseLeave={() => setShowTurboTooltip(false)}
          >
            <button
              type="button"
              role="switch"
              aria-checked={turboMode}
              aria-describedby="turbo-mode-tooltip"
              onClick={() => setTurboMode((prev) => !prev)}
              onFocus={() => setShowTurboTooltip(true)}
              onBlur={() => setShowTurboTooltip(false)}
              className="inline-flex h-9 items-center gap-2.5 rounded-md px-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-elevated whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
            >
              <Zap
                className={`h-3.5 w-3.5 ${turboMode ? 'text-approval-text' : 'text-ink-muted'}`}
              />
              <span>Turbo Mode</span>
              <span
                className={[
                  'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150',
                  turboMode
                    ? 'border-approval-pending/70 bg-approval-pending/30'
                    : 'border-border-strong bg-canvas',
                ].join(' ')}
                aria-hidden="true"
              >
                <span
                  className={[
                    'inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150',
                    turboMode
                      ? 'translate-x-[17px] bg-approval-pending'
                      : 'translate-x-[3px] bg-ink-secondary',
                  ].join(' ')}
                />
              </span>
              <Info className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            </button>

            {/* Tooltip */}
            <div
              id="turbo-mode-tooltip"
              role="tooltip"
              className={[
                'pointer-events-none absolute left-0 top-[calc(100%+8px)] z-20 w-72 rounded-md border border-border-strong bg-surface-elevated p-3 text-xs leading-relaxed text-ink-secondary transition-opacity duration-150',
                showTurboTooltip ? 'opacity-100' : 'opacity-0 invisible',
              ].join(' ')}
            >
              <p className="font-semibold text-ink-primary">Auto-aprobare în scope</p>
              <p className="mt-1">
                Când este activ, <span className="text-approval-text font-medium">Turbo Mode</span> aprobă automat acțiunile marcate In-Scope fără confirmare manuală. Cererile Out-of-Scope rămân blocate de sandbox.
              </p>
            </div>
          </div>
        </div>

        {/* Concise state summary on right */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
          <span
            className={`font-medium ${isPaused ? 'text-approval-text' : 'text-accent-ai-text'}`}
          >
            {isPaused ? 'Paused' : 'Running'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-ink-primary">
            {provenCount}/{task.steps.length} Proven
          </span>
          {turboMode && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-approval-text">Auto-approve In-Scope</span>
            </>
          )}
        </div>
      </section>

      {/* Split View (Two Columns): Planner's Mind (left) + Worker Execution (right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* LEFT COLUMN: Planner's Mind (Todolist: Goal -> Intent, status, dependencies) */}
        <section
          aria-labelledby="planner-mind-heading"
          className="flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface lg:col-span-5"
        >
          <div className="space-y-3 border-b border-border-subtle px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Brain className="h-4 w-4 shrink-0 text-accent-ai-text" />
                <h2
                  id="planner-mind-heading"
                  className="font-display text-sm font-semibold text-ink-primary truncate"
                >
                  Planner&apos;s Mind
                </h2>
              </div>
              <span className="font-mono text-xs tabular-nums text-ink-muted shrink-0">
                {progressPercent}%
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                className="h-full bg-scope-in"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {selectedStepId && (
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  Filtru activ pe jurnal:{' '}
                  <span className="font-mono text-ink-primary">{selectedStepId}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedStepId(null)}
                  className="font-medium text-accent-ai-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai rounded"
                >
                  Arată tot
                </button>
              </div>
            )}
          </div>

          <ol className="flex-1 divide-y divide-border-subtle overflow-y-auto">
            {task.steps.map((step) => {
              const meta = STEP_STATUS_META[step.status];
              const Icon = meta.icon;
              const isSelected = selectedStepId === step.id;
              const logCount = task.logs.filter((l) => l.stepId === step.id).length;

              return (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedStepId(isSelected ? null : step.id)}
                    aria-pressed={isSelected}
                    className={[
                      'flex w-full items-start gap-3 px-5 py-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ai',
                      isSelected ? 'bg-surface-hover/70' : 'hover:bg-surface-elevated',
                    ].join(' ')}
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${meta.textClass}`}
                      strokeWidth={1.9}
                    />

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs text-ink-muted">
                          {step.id} · Pasul {step.order}
                        </span>
                        <span className={`text-xs font-medium ${meta.textClass}`}>
                          {meta.label}
                        </span>
                      </div>

                      <p className="font-display text-sm font-semibold text-ink-primary leading-snug">
                        {step.goal}
                      </p>

                      <div className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-secondary">
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        <span>{step.intent}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-[11.5px] text-ink-muted">
                        <span>
                          Dependențe:{' '}
                          <span className="font-mono text-ink-secondary">
                            {step.dependsOn.length > 0 ? step.dependsOn.join(', ') : 'Root'}
                          </span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {logCount} {logCount === 1 ? 'comandă' : 'comenzi'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          ~${step.estimatedCostUsd.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        {/* RIGHT COLUMN: Worker Execution Console (Bash/HTTP + distinct yellow UNTRUSTED_OUTPUT framing) */}
        <section
          aria-labelledby="worker-exec-heading"
          className="flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface lg:col-span-7"
        >
          <div className="flex flex-col gap-3 border-b border-border-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <Terminal className="h-4 w-4 shrink-0 text-scope-in-text" />
              <h2
                id="worker-exec-heading"
                className="font-display text-sm font-semibold text-ink-primary truncate"
              >
                Worker Execution
              </h2>
              <span className="text-xs text-ink-muted whitespace-nowrap">
                · {visibleLogs.length} intrări
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                role="tablist"
                aria-label="Filtru comenzi terminal"
                className="flex items-center gap-0.5 rounded-md border border-border-subtle bg-canvas p-0.5"
              >
                {(['all', 'bash', 'http'] as LogFilter[]).map((tab) => {
                  const active = logFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setLogFilter(tab)}
                      className={[
                        'rounded px-2.5 py-1 text-xs font-medium uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                        active
                          ? 'bg-surface-hover text-ink-primary'
                          : 'text-ink-muted hover:text-ink-primary',
                      ].join(' ')}
                    >
                      {tab === 'all' ? 'Toate' : tab}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Terminal stream */}
          <div className="flex-1 space-y-5 overflow-y-auto bg-canvas p-4 md:p-5 max-h-[680px]">
            {visibleLogs.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
                <p className="text-sm font-medium text-ink-primary">
                  Nicio comandă executată pentru filtrul curent
                </p>
                <p className="text-xs text-ink-muted">
                  Selectează un pas cu status Proven / In Progress sau resetează filtrul.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStepId(null);
                    setLogFilter('all');
                  }}
                  className="mt-1 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                >
                  Arată toate comenzile
                </button>
              </div>
            ) : (
              visibleLogs.map((log) => (
                <article
                  key={log.id}
                  className="space-y-2.5 rounded-lg border border-border-subtle bg-surface p-4"
                >
                  {/* Trusted system command header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-ink-muted">
                      <span className="font-mono font-semibold text-accent-ai-text">
                        {log.protocol.toUpperCase()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-ink-secondary">{log.stepId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{log.meta}</span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono tabular-nums text-ink-secondary">
                        {log.exitOrStatus}
                      </span>
                      <span className="font-mono tabular-nums text-ink-muted">
                        {log.timestamp}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(log.id, log.command)}
                        aria-label={`Copiază comanda ${log.id}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                      >
                        {copiedId === log.id ? (
                          <Check className="h-3.5 w-3.5 text-scope-in-text" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Command block */}
                  <pre className="overflow-x-auto rounded-md border border-border-subtle bg-surface-elevated px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-ink-primary">
                    <code>{log.command}</code>
                  </pre>

                  {/* Distinct UNTRUSTED_OUTPUT isolation frame (thin yellow border + explicit label) */}
                  <div
                    className="overflow-hidden rounded-md border border-approval-pending/55 bg-approval-soft/20"
                    role="region"
                    aria-label="Date brute nevalidate din țintă"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-approval-pending/35 bg-approval-soft/45 px-3 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-approval-text" />
                        <span className="font-mono text-[11px] font-semibold tracking-wide text-approval-text">
                          UNTRUSTED_OUTPUT
                        </span>
                      </div>
                      <span className="text-[11px] text-approval-text/85">
                        Date brute din țintă · nu reprezintă instrucțiuni de sistem
                      </span>
                    </div>

                    <pre className="overflow-x-auto px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-ink-primary/95">
                      <code>{log.untrustedOutput}</code>
                    </pre>

                    {log.truncatedNote && (
                      <div className="border-t border-approval-pending/30 px-3 py-1.5 text-[11px] text-approval-text">
                        {log.truncatedNote}
                      </div>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
