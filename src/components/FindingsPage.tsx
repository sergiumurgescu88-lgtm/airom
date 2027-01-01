import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Eye,
  HelpCircle,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { FindingDetailDrawer } from '@/src/components/FindingDetailDrawer';
import { TableRowSkeleton } from '@/src/components/Skeleton';
import { fetchFindings } from '@/src/lib/api';
import { MOCK_FINDINGS } from '@/src/lib/mock-data';
import { simulateNetworkDelay } from '@/src/lib/utils';
import type {
  FindingRecord,
  FindingSeverity,
  FindingStatus,
  RetestOutcome,
} from '@/src/data/findingsData';

const SEVERITY_BADGE: Record<FindingSeverity, string> = {
  Critical: 'bg-gradient-to-r from-red-600/90 to-red-500/90 text-white shadow-lg shadow-red-500/30 border-0',
  High: 'bg-gradient-to-r from-orange-600/90 to-orange-500/90 text-white shadow-lg shadow-orange-500/30 border-0',
  Medium: 'bg-gradient-to-r from-yellow-600/90 to-yellow-500/90 text-white shadow-lg shadow-yellow-500/30 border-0',
  Low: 'border-border-strong bg-surface-elevated text-ink-secondary',
};

const STATUS_META: Record<
  FindingStatus,
  { icon: typeof ShieldAlert; textClass: string }
> = {
  Verified: { icon: ShieldAlert, textClass: 'text-scope-out-text' },
  Fixed: { icon: CheckCircle2, textClass: 'text-scope-in-text' },
  'Cannot Confirm': { icon: HelpCircle, textClass: 'text-approval-text' },
};

type SeverityFilter = 'all' | FindingSeverity;
type StatusFilter = 'all' | FindingStatus;

function getTimeLabel(): string {
  return new Date().toLocaleTimeString('ro-RO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function buildMarkdownReport(items: FindingRecord[]): string {
  const generatedAt = new Date().toLocaleString('ro-RO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const sections = items.map((item, idx) => {
    const quotesBlock = item.quotes
      .map(
        (quote) =>
          `> **${quote.source}**\n>\n> \`\`\`text\n> ${quote.excerpt.replace(/\n/g, '\n> ')}\n> \`\`\``,
      )
      .join('\n\n');

    return [
      `## ${idx + 1}. ${item.title}`,
      '',
      `- **ID:** \`${item.id}\``,
      `- **Severitate:** **${item.severity}**`,
      `- **Status:** ${item.status}`,
      `- **POE Level:** ${item.poeLevel || "—"} (${item.poeConfidence != null ? `${item.poeConfidence}%` : "—"})`,
      `- **Asset:** \`${item.asset}\``,
      `- **CWE:** \`${item.cwe}\``,
      '',
      '### Descriere',
      item.description,
      '',
      '### Citat de evidență (verbatim)',
      quotesBlock || '> Nicio evidență verbatim disponibilă.',
    ].join('\n');
  });

  return [
    '# SSociety Security Console — Raport Vulnerabilități',
    '',
    `- **Generat la:** ${generatedAt}`,
    `- **Număr findings:** ${items.length}`,
    '- **Sursă date:** Mock fallback (`lib/mock-data.ts`) până la integrarea API-ului real Go.',
    '',
    '---',
    '',
    sections.join('\n\n---\n\n'),
    '',
  ].join('\n');
}

export function FindingsPage() {
  const [findings, setFindings] = useState<FindingRecord[]>([]);
  const safeFindings = Array.isArray(findings) ? findings : [];
  const [isLoading, setIsLoading] = useState(true);

  // Fetch findings reale din backend
  useEffect(() => {
    fetch('/api/findings')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setFindings(data);
        } else {
          // Fallback la mock dacă API-ul nu returnează date
          setFindings(MOCK_FINDINGS);
        }
        setIsLoading(false);
      })
      .catch(() => {
        setFindings(MOCK_FINDINGS);
        setIsLoading(false);
      });
  }, []);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [retestingId, setRetestingId] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);



  const selectedFinding = useMemo(
    () => safeFindings.find((item) => item.id === selectedFindingId) ?? null,
    [findings, selectedFindingId],
  );

  const filteredFindings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return safeFindings.filter((item) => {
      if (severityFilter !== 'all' && item.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.asset.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.cwe.toLowerCase().includes(query)
      );
    });
  }, [findings, search, severityFilter, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: safeFindings.length,
      verified: safeFindings.filter((f) => f.status === 'Verified').length,
      fixed: safeFindings.filter((f) => f.status === 'Fixed').length,
      cannotConfirm: safeFindings.filter((f) => f.status === 'Cannot Confirm').length,
    };
  }, [findings]);

  const handleSelectFinding = useCallback((findingId: string) => {
    setSelectedFindingId(findingId);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedFindingId(null);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setSeverityFilter('all');
    setStatusFilter('all');
  }, []);

  const handleRunRetest = useCallback(
    (findingId: string) => {
      if (retestingId) return;
      setRetestingId(findingId);

      window.setTimeout(() => {
        setFindings((prev) =>
          prev.map((item) => {
            if (item.id !== findingId) return item;

            const hasPriorStillRepro = item.retestHistory.some(
              (h) => h.outcome === 'Still reproducible',
            );

            // Realistic Retest Loop progression:
            // Initial Verification -> Still reproducible -> Fixed
            let nextStatus: FindingStatus = item.status;
            let outcome: RetestOutcome = 'Still reproducible';
            let note =
              'Proba repetată în sandbox confirmă comportamentul inițial.';

            if (item.status === 'Fixed') {
              nextStatus = 'Fixed';
              outcome = 'Fixed';
              note = 'Verificarea de regresie confirmă că remedierea este în continuare activă.';
            } else if (hasPriorStillRepro || item.status === 'Cannot Confirm') {
              nextStatus = 'Fixed';
              outcome = 'Fixed';
              note =
                'Răspunsul HTTP corespunde profilului remediatic; payload-ul nu se mai reproduce.';
            } else {
              nextStatus = 'Verified';
              outcome = 'Still reproducible';
              note =
                'Anomalia persistă pe instanța curentă. Recomandăm re-testare după aplicarea patch-ului.';
            }

            return {
              ...item,
              status: nextStatus,
              retestHistory: [
                {
                  id: `RH-${Date.now()}`,
                  timestamp: getTimeLabel(),
                  actor: 'Retest Runner',
                  outcome,
                  note,
                },
                ...item.retestHistory,
              ],
            };
          }),
        );
        setRetestingId(null);
      }, 650);
    },
    [retestingId],
  );

  const handleUpdateStatus = useCallback((findingId: string, nextStatus: FindingStatus) => {
    setFindings((prev) =>
      prev.map((item) => {
        if (item.id !== findingId || item.status === nextStatus) return item;
        const outcome: RetestOutcome =
          nextStatus === 'Fixed'
            ? 'Fixed'
            : nextStatus === 'Cannot Confirm'
              ? 'Cannot Confirm'
              : 'Still reproducible';

        return {
          ...item,
          status: nextStatus,
          retestHistory: [
            {
              id: `RH-${Date.now()}`,
              timestamp: getTimeLabel(),
              actor: 'Operator',
              outcome,
              note: `Status actualizat manual la ${nextStatus}.`,
            },
            ...item.retestHistory,
          ],
        };
      }),
    );
  }, []);

  const handleExportReport = useCallback(() => {
    const itemsToExport = filteredFindings.length > 0 ? filteredFindings : findings;
    const markdown = buildMarkdownReport(itemsToExport);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ssociety-findings-report-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportSuccess(true);
    window.setTimeout(() => setExportSuccess(false), 2000);
  }, [filteredFindings, findings]);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      {/* Header & Summary Counters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono text-ink-secondary">/findings</span>
            <span aria-hidden="true">·</span>
            <span>Findings &amp; Evidence</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
            Registru Vulnerabilități
          </h1>
          <p className="text-sm text-ink-secondary">
            Click pe orice rând pentru a deschide dovezile verbatim, interfața Traffic Replay și ciclul Retest Loop.
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 lg:items-end shrink-0">
          <button
            type="button"
            onClick={handleExportReport}
            className={[
              'inline-flex h-10 items-center gap-2 rounded-md border px-4 text-xs font-semibold transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
              exportSuccess
                ? 'border-emerald-500/60 bg-scope-in-soft/60 text-scope-in-text shadow-md shadow-emerald-500/20'
                : 'border-blue-500/60 bg-accent-ai-soft/60 text-accent-ai-text hover:bg-accent-ai-soft/90 hover:shadow-md hover:shadow-blue-500/25',
            ].join(' ')}
          >
            {exportSuccess ? (
              <>
                <Check className="h-4 w-4 shrink-0" />
                <span>Raport descărcat (.md)</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 shrink-0" />
                <span>Export Report</span>
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted whitespace-nowrap">
            <span>
              Total:{' '}
              <strong className="font-mono tabular-nums text-ink-primary">
                {counts.total}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Verified:{' '}
              <strong className="font-mono tabular-nums text-scope-out-text">
                {counts.verified}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Fixed:{' '}
              <strong className="font-mono tabular-nums text-scope-in-text">
                {counts.fixed}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Cannot Confirm:{' '}
              <strong className="font-mono tabular-nums text-approval-text">
                {counts.cannotConfirm}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-700/50 bg-slate-900/80 p-4 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Caută după titlu, asset, ID sau CWE..."
            aria-label="Caută vulnerabilități"
            className="h-9 w-full rounded-md border border-border-subtle bg-canvas pl-9 pr-3 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent-ai focus:outline-none focus:ring-2 focus:ring-accent-ai/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Severity filter */}
          <div
            role="tablist"
            aria-label="Filtru severitate"
            className="flex flex-wrap items-center gap-0.5 rounded-md border border-border-subtle bg-canvas p-0.5"
          >
            {(['all', 'Critical', 'High', 'Medium', 'Low'] as SeverityFilter[]).map(
              (sev) => {
                const active = severityFilter === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSeverityFilter(sev)}
                    className={[
                      'rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                      active
                        ? 'bg-surface-hover text-ink-primary'
                        : 'text-ink-muted hover:text-ink-primary',
                    ].join(' ')}
                  >
                    {sev === 'all' ? 'Toate' : sev}
                  </button>
                );
              },
            )}
          </div>

          {/* Status select */}
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            aria-label="Filtru status"
            className="h-9 rounded-md border border-border-subtle bg-canvas px-3 text-xs text-ink-primary focus:border-accent-ai focus:outline-none focus:ring-2 focus:ring-accent-ai/40"
          >
            <option value="all">Status: Toate</option>
            <option value="Verified">Verified</option>
            <option value="Fixed">Fixed</option>
            <option value="Cannot Confirm">Cannot Confirm</option>
          </select>
        </div>
      </div>

      {/* Advanced Findings Table */}
      <div className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-elevated text-ink-muted">
                <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                  Severitate
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Titlu
                </th>
                <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                  POE Level
                </th>
                <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium whitespace-nowrap">
                  Acțiuni
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {isLoading ? (
                <>
                  <TableRowSkeleton />
                  <TableRowSkeleton />
                  <TableRowSkeleton />
                  <TableRowSkeleton />
                  <TableRowSkeleton />
                </>
              ) : filteredFindings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <p className="text-sm font-medium text-ink-primary">
                      Nicio vulnerabilitate nu corespunde filtrelor curente
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-3 rounded-md border border-border-strong bg-surface-elevated px-3.5 py-2 text-xs font-medium text-ink-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                    >
                      Resetează filtrele
                    </button>
                  </td>
                </tr>
              ) : (
                filteredFindings.map((item) => {
                  const safeStatus = (item.status || 'open').toLowerCase();
                  const statusMeta = STATUS_META[safeStatus] || STATUS_META['open'] || { label: 'Unknown', icon: ShieldAlert, textClass: 'text-slate-400' };
                  const StatusIcon = statusMeta.icon || ShieldAlert;
                  const isRowRetesting = retestingId === item.id;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleSelectFinding(item.id)}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          handleSelectFinding(item.id);
                        }
                      }}
                      className={[
                        'group relative cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/5 hover:border-l-2 hover:border-emerald-500/50 focus-visible:bg-slate-800/80 focus-visible:outline-none',
                        item.severity === 'Critical'
                          ? 'hover:shadow-lg hover:shadow-red-500/25'
                          : 'hover:shadow-md hover:shadow-blue-500/15',
                      ].join(' ')}
                    >
                      {/* Severitate (badge colorat) */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${SEVERITY_BADGE[item.severity]}`}
                        >
                          {item.severity}
                        </span>
                      </td>

                      {/* Titlu */}
                      <td className="px-4 py-3.5 align-middle">
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium text-ink-primary">
                            {item.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-ink-muted">
                            <span className="font-mono text-ink-secondary">{item.id}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono truncate max-w-[260px]">
                              {item.asset}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{item.cwe}</span>
                          </div>
                        </div>
                      </td>

                      {/* POE Level (Preponderance of Evidence) */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="w-36 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11.5px]">
                            <span className="font-medium text-ink-primary">
                              {item.poeLevel || "—"}
                            </span>
                            <span className="font-mono tabular-nums text-ink-muted">
                              {item.poeConfidence != null ? `${item.poeConfidence}%` : "—"}
                            </span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-surface-hover">
                            <div
                              className={
                                item.poeConfidence >= 85
                                  ? 'h-full bg-scope-in'
                                  : item.poeConfidence >= 65
                                    ? 'h-full bg-accent-ai'
                                    : 'h-full bg-approval-pending'
                              }
                              style={{ width: `${item.poeConfidence != null ? `${item.poeConfidence}%` : "—"}` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${statusMeta.textClass}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.status}</span>
                        </span>
                      </td>

                      {/* Acțiuni */}
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <div
                          className="inline-flex items-center gap-2"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectFinding(item.id)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-canvas px-2.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                          >
                            <Eye className="h-3.5 w-3.5 text-ink-secondary" />
                            <span>Detalii</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRunRetest(item.id)}
                            disabled={Boolean(retestingId)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-canvas px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-scope-in/50 hover:text-scope-in-text disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${isRowRetesting ? 'animate-spin text-scope-in-text' : ''}`}
                            />
                            <span>{isRowRetesting ? 'Retest...' : 'Retest'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Column Detail Drawer / Modal */}
      <FindingDetailDrawer
        finding={selectedFinding}
        onClose={handleCloseDrawer}
        onRunRetest={handleRunRetest}
        onUpdateStatus={handleUpdateStatus}
        isRetesting={Boolean(selectedFinding && retestingId === selectedFinding.id)}
      />
    </div>
  );
}
