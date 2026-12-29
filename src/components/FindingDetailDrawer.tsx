import { memo, useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  History,
  Play,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  FindingRecord,
  FindingSeverity,
  FindingStatus,
} from '@/src/data/findingsData';

interface FindingDetailDrawerProps {
  finding: FindingRecord | null;
  onClose: () => void;
  onRunRetest: (findingId: string) => void;
  onUpdateStatus: (findingId: string, nextStatus: FindingStatus) => void;
  isRetesting: boolean;
}

const SEVERITY_BADGE: Record<FindingSeverity, string> = {
  Critical: 'border-scope-out/50 bg-scope-out-soft/60 text-scope-out-text',
  High: 'border-approval-pending/50 bg-approval-soft/60 text-approval-text',
  Medium: 'border-accent-ai/50 bg-accent-ai-soft/60 text-accent-ai-text',
  Low: 'border-border-strong bg-surface-elevated text-ink-secondary',
};

const OUTCOME_STYLE: Record<string, string> = {
  'Initial Verification': 'text-accent-ai-text',
  'Still reproducible': 'text-scope-out-text',
  Fixed: 'text-scope-in-text',
  'Cannot Confirm': 'text-approval-text',
};

function getNowTimestamp(): string {
  const now = new Date();
  return now.toLocaleTimeString('ro-RO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export const FindingDetailDrawer = memo(function FindingDetailDrawer({
  finding,
  onClose,
  onRunRetest,
  onUpdateStatus,
  isRetesting,
}: FindingDetailDrawerProps) {
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [lastReplayAt, setLastReplayAt] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setIsReplaying(false);
    setReplayCount(0);
    setLastReplayAt(null);
  }, [finding?.id]);

  useEffect(() => {
    if (!finding) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [finding, onClose]);

  const handleReplay = useCallback(() => {
    if (isReplaying) return;
    setIsReplaying(true);
    window.setTimeout(() => {
      setIsReplaying(false);
      setReplayCount((c) => c + 1);
      setLastReplayAt(getNowTimestamp());
    }, 550);
  }, [isReplaying]);

  const handleCopy = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
      }, 1500);
    } catch {
      setCopiedKey(null);
    }
  }, []);

  const handleRetestClick = useCallback(() => {
    if (!finding) return;
    onRunRetest(finding.id);
  }, [finding, onRunRetest]);

  const handleStatusClick = useCallback(
    (statusOption: FindingStatus) => {
      if (!finding) return;
      onUpdateStatus(finding.id, statusOption);
    },
    [finding, onUpdateStatus],
  );

  if (!finding) return null;

  const isPatched = finding.status === 'Fixed';
  const activeResponse = isPatched
    ? finding.traffic.patchedResponse
    : finding.traffic.vulnerableResponse;
  const activeStatusLine = isPatched
    ? finding.traffic.patchedStatus
    : finding.traffic.vulnerableStatus;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finding-drawer-title"
    >
      {/* Backdrop: subtle darkening + blur */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 bg-black/40 backdrop-blur-sm"
      />

      {/* Right Slide-In 3-Column Drawer Panel */}
      <div className="animate-slide-in-right relative z-10 flex h-full w-full max-w-[1180px] flex-col overflow-hidden border-l border-slate-700/60 bg-slate-900/95 shadow-2xl backdrop-blur-md">
        {/* Top Bar */}
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 font-medium ${SEVERITY_BADGE[finding.severity]}`}
              >
                {finding.severity}
              </span>
              <span className="font-mono text-ink-secondary">{finding.id}</span>
              <span className="text-ink-muted" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-ink-secondary">
                CVSS {finding.cvss.toFixed(1)}
              </span>
              <span className="text-ink-muted" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-ink-muted">{finding.cwe}</span>
              <span className="text-ink-muted" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-ink-secondary truncate">{finding.asset}</span>
            </div>

            <h2
              id="finding-drawer-title"
              className="font-display text-lg font-bold tracking-tight text-ink-primary sm:text-xl"
            >
              {finding.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Închide panoul de detalii"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* 3-Column Body */}
        <div className="grid flex-1 grid-cols-1 divide-y divide-border-subtle overflow-y-auto lg:grid-cols-3 lg:divide-y-0 lg:divide-x">
          {/* COL 1: Descriere tehnică & Citate verbatim */}
          <section
            aria-label="Descriere tehnică și dovezi verbatim"
            className="flex flex-col gap-5 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-ink-primary">
                01. Descriere &amp; Dovezi Verbatim
              </h3>
              <span className="text-xs text-ink-muted font-mono tabular-nums">
                POE {finding.poeConfidence}%
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-ink-muted">Descriere tehnică</p>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {finding.description}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-ink-muted">
                Citate exacte (verbatim)
              </p>
              <div className="space-y-3">
                {finding.quotes.map((quote) => (
                  <div
                    key={quote.id}
                    className="rounded-md border border-approval-pending/45 bg-approval-soft/15 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 text-approval-text font-medium">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        <span>{quote.source}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(quote.id, quote.excerpt)}
                        aria-label="Copiază citatul verbatim"
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                      >
                        {copiedKey === quote.id ? (
                          <Check className="h-3 w-3 text-scope-in-text" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                    <blockquote className="font-mono text-xs leading-relaxed text-ink-primary break-words">
                      {quote.excerpt}
                    </blockquote>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto space-y-1.5 border-t border-border-subtle pt-4">
              <p className="text-xs font-medium text-ink-muted">Remediere recomandată</p>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {finding.remediation}
              </p>
            </div>
          </section>

          {/* COL 2: Traffic Replay (HTTP Request / Response + Replay Request) */}
          <section
            aria-label="Traffic Replay"
            className="flex flex-col gap-4 bg-canvas/35 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-ink-primary">
                02. Traffic Replay
              </h3>
              <span className="text-xs text-ink-muted font-mono tabular-nums">
                {lastReplayAt ? `Replayed ${lastReplayAt}` : `Capturat ${finding.traffic.capturedAt}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReplay}
                disabled={isReplaying}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-blue-500/55 bg-accent-ai-soft/50 px-3.5 text-xs font-medium text-accent-ai-text transition-all duration-200 hover:bg-accent-ai-soft/80 hover:shadow-md hover:shadow-blue-500/20 disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
              >
                {isReplaying ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>{isReplaying ? 'Se retrimite...' : 'Replay Request'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy('curl', finding.traffic.curlCommand)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
              >
                {copiedKey === 'curl' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-scope-in-text" />
                    <span className="text-scope-in-text">Copiat</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiază cURL</span>
                  </>
                )}
              </button>
            </div>

            {/* HTTP Request */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink-muted">HTTP Request</span>
                <span className="font-mono text-ink-muted">Recording Proxy</span>
              </div>
              <pre className="overflow-x-auto rounded-md border border-border-subtle bg-canvas p-3.5 font-mono text-[11.5px] leading-relaxed text-ink-primary">
                <code>{finding.traffic.request}</code>
              </pre>
            </div>

            {/* HTTP Response */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink-muted">
                  HTTP Response {replayCount > 0 ? `(Replay #${replayCount})` : ''}
                </span>
                <span
                  className={`font-mono font-medium tabular-nums ${
                    isPatched ? 'text-scope-in-text' : 'text-scope-out-text'
                  }`}
                >
                  {activeStatusLine}
                </span>
              </div>
              <pre
                className={[
                  'overflow-x-auto rounded-md border bg-canvas p-3.5 font-mono text-[11.5px] leading-relaxed text-ink-primary transition-opacity duration-150',
                  isPatched ? 'border-scope-in/45' : 'border-scope-out/40',
                  isReplaying ? 'opacity-50' : 'opacity-100',
                ].join(' ')}
              >
                <code>{activeResponse}</code>
              </pre>
            </div>
          </section>

          {/* COL 3: Retest Loop & Istoric statusuri */}
          <section
            aria-label="Retest Loop și istoric statusuri"
            className="flex flex-col gap-5 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-ink-primary">
                03. Retest Loop
              </h3>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                {finding.status === 'Fixed' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-scope-in-text" />
                ) : finding.status === 'Cannot Confirm' ? (
                  <HelpCircle className="h-3.5 w-3.5 text-approval-text" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 text-scope-out-text" />
                )}
                <span>{finding.status}</span>
              </span>
            </div>

            {/* Primary Retest Action */}
            <div className="space-y-3 rounded-md border border-border-subtle bg-surface-elevated p-4">
              <p className="text-xs leading-relaxed text-ink-secondary">
                Rulează o verificare izolată în sandbox pentru a confirma dacă vulnerabilitatea este încă reproductibilă sau a fost remediată.
              </p>

              <button
                type="button"
                onClick={handleRetestClick}
                disabled={isRetesting}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-emerald-500/55 bg-scope-in-soft/50 px-4 text-xs font-semibold text-scope-in-text transition-all duration-200 hover:bg-scope-in-soft/80 hover:shadow-md hover:shadow-emerald-500/20 disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRetesting ? 'animate-spin' : ''}`} />
                <span>{isRetesting ? 'Se execută retest...' : 'Run Retest'}</span>
              </button>

              {/* Manual status override */}
              <div className="space-y-1.5 pt-2 border-t border-border-subtle">
                <span className="text-[11px] text-ink-muted">Actualizare manuală status</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['Verified', 'Fixed', 'Cannot Confirm'] as FindingStatus[]).map(
                    (statusOption) => {
                      const active = finding.status === statusOption;
                      return (
                        <button
                          key={statusOption}
                          type="button"
                          onClick={() => handleStatusClick(statusOption)}
                          className={[
                            'rounded px-2.5 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                            active
                              ? 'border-border-strong bg-surface-hover text-ink-primary'
                              : 'border-border-subtle bg-canvas text-ink-muted hover:text-ink-primary',
                          ].join(' ')}
                        >
                          {statusOption}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            </div>

            {/* Status history timeline */}
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <History className="h-3.5 w-3.5" />
                <span>Istoric statusuri ({finding.retestHistory.length})</span>
              </div>

              <ol className="space-y-2.5">
                {finding.retestHistory.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-md border border-border-subtle bg-canvas/55 p-3 space-y-1 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`font-medium ${OUTCOME_STYLE[entry.outcome] ?? 'text-ink-primary'}`}
                      >
                        {entry.outcome}
                      </span>
                      <span className="font-mono tabular-nums text-ink-muted">
                        {entry.timestamp}
                      </span>
                    </div>
                    <p className="text-ink-secondary leading-relaxed">{entry.note}</p>
                    <p className="text-[11px] text-ink-muted">Actor: {entry.actor}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});
