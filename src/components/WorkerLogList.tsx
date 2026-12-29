import { memo } from 'react';
import { AlertTriangle, Check, Copy } from 'lucide-react';
import type { WorkerCommandLog } from '@/src/data/taskExecutionData';

interface WorkerLogListProps {
  logs: WorkerCommandLog[];
  isLoading: boolean;
  copiedId: string | null;
  streamKey: number;
  selectedTaskId: string;
  selectedStepId: string | null;
  logFilter: string;
  onCopy: (id: string, text: string) => void;
  onResetFilters: () => void;
}

export const WorkerLogList = memo(function WorkerLogList({
  logs,
  isLoading,
  copiedId,
  streamKey,
  selectedTaskId,
  selectedStepId,
  logFilter,
  onCopy,
  onResetFilters,
}: WorkerLogListProps) {
  if (isLoading && logs.length === 0) {
    return (
      <div
        aria-label="Se încarcă jurnalul Worker Execution"
        className="flex-1 space-y-4 overflow-y-auto bg-canvas p-4 md:p-5 max-h-[680px]"
      >
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="space-y-3 rounded-lg border border-slate-700/50 bg-slate-900/75 p-4 animate-pulse"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-3 w-44 rounded bg-slate-800" />
              <div className="h-3 w-24 rounded bg-slate-800" />
            </div>
            <div className="h-12 w-full rounded-md bg-slate-800/80" />
            <div className="h-14 w-full rounded-md bg-slate-800/50" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-5 overflow-y-auto bg-canvas p-4 md:p-5 max-h-[680px]">
      {logs.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm font-medium text-ink-primary">
            Nicio comandă executată pentru filtrul curent
          </p>
          <p className="text-xs text-ink-muted">
            Selectează un pas cu status Proven / In Progress sau resetează filtrul.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-1 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            Arată toate comenzile
          </button>
        </div>
      ) : (
        logs.map((log, logIdx) => {
          const commandLines = log.command.split('\n');
          const outputLines = log.untrustedOutput.split('\n');
          const baseDelay = Math.min(logIdx * 70, 280);

          return (
            <article
              key={`${log.id}-${log.id.startsWith('LIVE-') ? streamKey : selectedTaskId}-${selectedStepId ?? 'all'}-${logFilter}`}
              style={{ animationDelay: `${baseDelay}ms` }}
              className="animate-terminal-line space-y-2.5 rounded-lg border border-slate-700/50 bg-slate-900/75 p-4 transition-all duration-300 ease-out hover:border-slate-600/70"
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
                    onClick={() => onCopy(log.id, log.command)}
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

              {/* Command block with staggered line-by-line fade-in */}
              <div className="overflow-x-auto rounded-md border border-border-subtle bg-surface-elevated px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-ink-primary">
                {commandLines.map((line, idx) => (
                  <div
                    key={`${log.id}-cmd-${idx}`}
                    style={{ animationDelay: `${baseDelay + 40 + idx * 55}ms` }}
                    className="animate-terminal-line whitespace-pre"
                  >
                    {line}
                  </div>
                ))}
              </div>

              {/* Distinct UNTRUSTED_OUTPUT isolation frame with staggered lines */}
              <div
                className="overflow-hidden rounded-md border border-yellow-500/55 bg-approval-soft/20 shadow-md shadow-yellow-500/10"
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

                <div className="overflow-x-auto px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-ink-primary/95">
                  {outputLines.map((line, idx) => (
                    <div
                      key={`${log.id}-out-${idx}`}
                      style={{
                        animationDelay: `${baseDelay + 110 + idx * 65}ms`,
                      }}
                      className="animate-terminal-line whitespace-pre"
                    >
                      {line}
                    </div>
                  ))}
                </div>

                {log.truncatedNote && (
                  <div className="border-t border-approval-pending/30 px-3 py-1.5 text-[11px] text-approval-text">
                    {log.truncatedNote}
                  </div>
                )}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
});
