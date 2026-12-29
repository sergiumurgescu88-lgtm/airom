import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  GlobeLock,
  Hand,
  KeyRound,
  Lock,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ApprovalCardSkeleton } from '@/src/components/Skeleton';
import { simulateNetworkDelay } from '@/src/lib/utils';
import type {
  ApprovalRequest,
  ApprovalStatus,
  BlockingRuleType,
} from '@/src/data/approvalsData';

interface ApprovalsPageProps {
  items: ApprovalRequest[];
  onApprove: (id: string, modifiedCommand?: string) => void;
  onDeny: (id: string) => void;
}

type QueueTab = 'pending' | 'processed' | 'all';

const RULE_META: Record<
  BlockingRuleType,
  { textClass: string; borderClass: string; bgClass: string }
> = {
  'Scope Deny Rule': {
    textClass: 'text-scope-out-text',
    borderClass: 'border-scope-out/45',
    bgClass: 'bg-scope-out-soft/45',
  },
  'Out of Budget': {
    textClass: 'text-approval-text',
    borderClass: 'border-approval-pending/45',
    bgClass: 'bg-approval-soft/45',
  },
  'Privileged Action Gate': {
    textClass: 'text-accent-ai-text',
    borderClass: 'border-accent-ai/45',
    bgClass: 'bg-accent-ai-soft/45',
  },
};

const STATUS_LABEL: Record<ApprovalStatus, { label: string; textClass: string }> = {
  pending: { label: 'Pending Decision', textClass: 'text-approval-text' },
  approved: { label: 'Approved', textClass: 'text-scope-in-text' },
  denied: { label: 'Denied', textClass: 'text-scope-out-text' },
};

export function ApprovalsPage({ items, onApprove, onDeny }: ApprovalsPageProps) {
  const [activeTab, setActiveTab] = useState<QueueTab>('pending');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCommand, setDraftCommand] = useState<string>('');
  const [browserHandedBack, setBrowserHandedBack] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    simulateNetworkDelay(800).then(() => {
      if (active) setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const pendingCount = useMemo(
    () => items.filter((item) => item.status === 'pending').length,
    [items],
  );
  const processedCount = items.length - pendingCount;

  const visibleItems = useMemo(() => {
    if (activeTab === 'pending') return items.filter((i) => i.status === 'pending');
    if (activeTab === 'processed') return items.filter((i) => i.status !== 'pending');
    return items;
  }, [items, activeTab]);

  const startModify = useCallback((item: ApprovalRequest) => {
    setEditingId(item.id);
    setDraftCommand(item.command);
  }, []);

  const cancelModify = useCallback(() => {
    setEditingId(null);
    setDraftCommand('');
  }, []);

  const submitModifyAndApprove = useCallback(
    (id: string) => {
      const trimmed = draftCommand.trim();
      if (!trimmed) return;
      onApprove(id, trimmed);
      setEditingId(null);
      setDraftCommand('');
    },
    [draftCommand, onApprove],
  );

  const handleToggleBrowserHandback = useCallback(() => {
    setBrowserHandedBack((prev) => !prev);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-8 px-4 py-6 md:px-8 md:py-8">
      {/* Header & Queue Filter Tabs */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono text-ink-secondary">/approvals</span>
            <span aria-hidden="true">·</span>
            <span>Human-in-the-Loop &amp; Interception Gate</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
            Coadă de Aprobări
          </h1>
          <p className="text-sm text-ink-secondary">
            Cererile blocate preventiv de sandbox sau buget așteaptă decizia explicită a operatorului.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filtru coadă aprobări"
          className="flex items-center gap-1 rounded-lg border border-border-subtle bg-surface p-1 shrink-0 self-start lg:self-auto"
        >
          {(
            [
              { id: 'pending', label: `Pending (${pendingCount})` },
              { id: 'processed', label: `Procesate (${processedCount})` },
              { id: 'all', label: `Toate (${items.length})` },
            ] as { id: QueueTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                  active
                    ? 'bg-surface-hover text-ink-primary'
                    : 'text-ink-muted hover:text-ink-primary',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Queue Cards */}
      <section aria-label="Cereri blocate" className="space-y-4">
        {isLoading ? (
          <>
            <ApprovalCardSkeleton />
            <ApprovalCardSkeleton />
            <ApprovalCardSkeleton />
          </>
        ) : visibleItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border-subtle bg-surface px-6 py-14 text-center">
            <ShieldCheck className="h-7 w-7 text-scope-in-text" strokeWidth={1.8} />
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-ink-primary">
                {activeTab === 'pending'
                  ? 'Nicio cerere nu așteaptă aprobare'
                  : 'Nicio cerere procesată încă'}
              </p>
              <p className="text-xs text-ink-muted">
                {activeTab === 'pending'
                  ? 'Toate acțiunile din coada Interception Gate au fost revizuite.'
                  : 'Aprobă sau respinge o cerere pentru a vedea istoricul deciziilor.'}
              </p>
            </div>
            {activeTab !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="rounded-md border border-border-strong bg-surface-elevated px-3.5 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
              >
                Vezi toate cererile
              </button>
            )}
          </div>
        ) : (
          visibleItems.map((item) => {
            const ruleStyle = RULE_META[item.rule];
            const statusInfo = STATUS_LABEL[item.status];
            const isEditing = editingId === item.id;
            const isPending = item.status === 'pending';

            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md transition-all duration-200 hover:border-slate-600/70"
              >
                {/* Top metadata row */}
                <div className="flex flex-col gap-3 border-b border-border-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="font-mono font-semibold text-ink-primary">
                      {item.id}
                    </span>
                    <span className="text-ink-muted" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-ink-secondary">{item.worker}</span>
                    <span className="text-ink-muted" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-ink-secondary">{item.target}</span>
                    {item.modified && (
                      <>
                        <span className="text-ink-muted" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-accent-ai-text font-medium">
                          Modificat de operator
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
                    {/* Rule Badge */}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-medium ${ruleStyle.borderClass} ${ruleStyle.bgClass} ${ruleStyle.textClass}`}
                    >
                      <GlobeLock className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.rule}</span>
                    </span>

                    <span className={`font-medium ${statusInfo.textClass}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                </div>

                {/* Body grid: Command + Rule explanation | Audit trail */}
                <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
                  {/* Left: Blocked Action & Rule reason */}
                  <div className="space-y-4 lg:col-span-7">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink-muted">
                          Acțiunea blocată ({item.protocol.toUpperCase()})
                        </span>
                        <span className="text-ink-muted">{item.estimatedImpact}</span>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2.5">
                          <label htmlFor={`edit-cmd-${item.id}`} className="sr-only">
                            Modifică comanda pentru {item.id}
                          </label>
                          <textarea
                            id={`edit-cmd-${item.id}`}
                            rows={4}
                            value={draftCommand}
                            onChange={(event) => setDraftCommand(event.target.value)}
                            className="w-full rounded-md border border-accent-ai bg-canvas p-3.5 font-mono text-xs leading-relaxed text-ink-primary focus:outline-none focus:ring-2 focus:ring-accent-ai/40"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => submitModifyAndApprove(item.id)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-scope-in/60 bg-scope-in-soft/60 px-3 text-xs font-semibold text-scope-in-text hover:bg-scope-in-soft/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Save &amp; Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelModify}
                              className="inline-flex h-8 items-center rounded-md border border-border-subtle bg-surface-elevated px-3 text-xs font-medium text-ink-secondary hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                            >
                              Anulează
                            </button>
                          </div>
                        </div>
                      ) : (
                        <pre className="overflow-x-auto rounded-md border border-border-subtle bg-canvas p-3.5 font-mono text-[12px] leading-relaxed text-ink-primary">
                          <code>{item.command}</code>
                        </pre>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-ink-secondary">
                      <span className="font-semibold text-ink-primary">Motiv blocare:</span>{' '}
                      {item.ruleReason}
                    </p>
                  </div>

                  {/* Right: Audit Trail ('Blocked by System') */}
                  <div className="space-y-2.5 lg:col-span-5 lg:border-l lg:border-border-subtle lg:pl-6">
                    <p className="text-xs font-medium text-ink-muted">Audit Trail</p>
                    <ol className="space-y-2.5">
                      {item.auditTrail.map((entry) => (
                        <li
                          key={entry.id}
                          className="rounded-md border border-border-subtle bg-canvas/55 p-3 space-y-1 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={[
                                'inline-flex items-center gap-1.5 font-semibold',
                                entry.actor === 'Blocked by System'
                                  ? 'text-scope-out-text'
                                  : entry.action === 'Approved' ||
                                      entry.action === 'Modified & Approved'
                                    ? 'text-scope-in-text'
                                    : 'text-ink-primary',
                              ].join(' ')}
                            >
                              {entry.actor === 'Blocked by System' ? (
                                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                              ) : null}
                              <span>{entry.actor}</span>
                            </span>
                            <span className="font-mono tabular-nums text-ink-muted">
                              {entry.timestamp}
                            </span>
                          </div>
                          <p className="text-ink-secondary leading-relaxed">
                            {entry.detail}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* Action Footer: Approve | Deny | Modify Command */}
                {isPending && !isEditing && (
                  <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle bg-surface-elevated/60 px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => onApprove(item.id)}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-emerald-500/60 bg-scope-in-soft/60 px-4 text-xs font-semibold text-scope-in-text transition-all duration-200 hover:bg-scope-in-soft/90 hover:shadow-md hover:shadow-emerald-500/20 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeny(item.id)}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-red-500/60 bg-scope-out-soft/60 px-4 text-xs font-semibold text-scope-out-text transition-all duration-200 hover:bg-scope-out-soft/90 hover:shadow-md hover:shadow-red-500/20 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Deny</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startModify(item)}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-blue-500/55 bg-accent-ai-soft/50 px-4 text-xs font-semibold text-accent-ai-text transition-all duration-200 hover:bg-accent-ai-soft/80 hover:shadow-md hover:shadow-blue-500/20 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                    >
                      <Edit3 className="h-4 w-4" />
                      <span>Modify Command</span>
                    </button>

                    <span className="ml-auto hidden font-mono text-[11.5px] tabular-nums text-ink-muted sm:inline">
                      Queued at {item.createdAt}
                    </span>
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>

      {/* Bottom Section: Shared Browser Takeover Placeholder */}
      <section
        aria-labelledby="browser-takeover-heading"
        className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md"
      >
        <div className="flex flex-col gap-3 border-b border-border-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <Monitor className="h-4 w-4 shrink-0 text-approval-text" />
            <div className="min-w-0">
              <h2
                id="browser-takeover-heading"
                className="font-display text-sm font-semibold text-ink-primary truncate"
              >
                Shared Browser Takeover
              </h2>
              <p className="text-xs text-ink-muted">
                Sesiune interactivă izolată pentru provocări care necesită intervenție umană.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleBrowserHandback}
            className={[
              'inline-flex h-9 items-center gap-2 rounded-md border px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
              browserHandedBack
                ? 'border-border-strong bg-surface-elevated text-ink-primary hover:bg-surface-hover'
                : 'border-approval-pending/60 bg-approval-soft/50 text-approval-text hover:bg-approval-soft/80',
            ].join(' ')}
          >
            <Hand className="h-4 w-4" />
            <span>
              {browserHandedBack ? 'Resume Manual Takeover' : 'Hand Back to Agent'}
            </span>
          </button>
        </div>

        {/* Simulated remote browser viewport */}
        <div className="bg-canvas p-5">
          <div className="overflow-hidden rounded-md border border-border-subtle bg-surface-elevated">
            {/* Browser chrome bar */}
            <div className="flex h-10 items-center justify-between gap-3 border-b border-border-subtle px-3.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Lock className="h-3.5 w-3.5 shrink-0 text-scope-in-text" />
                <span className="font-mono text-ink-secondary truncate">
                  https://auth.corp.internal/challenge/mfa-verify
                </span>
              </div>
              <span
                className={`shrink-0 font-medium ${
                  browserHandedBack ? 'text-scope-in-text' : 'text-approval-text'
                }`}
              >
                {browserHandedBack ? 'Agent Control' : 'Operator Control'}
              </span>
            </div>

            {/* Viewport content */}
            <div className="flex min-h-[210px] flex-col items-center justify-center gap-4 px-6 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-approval-text">
                {browserHandedBack ? (
                  <ShieldCheck className="h-6 w-6 text-scope-in-text" strokeWidth={1.8} />
                ) : (
                  <KeyRound className="h-6 w-6 text-approval-text" strokeWidth={1.8} />
                )}
              </span>

              <div className="space-y-1.5 max-w-md">
                <p className="font-display text-base font-semibold text-ink-primary">
                  {browserHandedBack
                    ? 'Controlul a fost predat înapoi către Worker 1'
                    : 'Waiting for operator to solve CAPTCHA/2FA'}
                </p>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {browserHandedBack
                    ? 'Sesiunea autentificată rămâne izolată în sandbox și Recording Proxy continuă capturarea traficului autorizat.'
                    : 'Placeholder vizual pentru sesiunea noVNC / Chromium headless. După rezolvarea provocării de autentificare, apasă Hand Back to Agent pentru a relua execuția autonomă.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
