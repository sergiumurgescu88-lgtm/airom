import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CornerDownLeft,
  LayoutDashboard,
  Network,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { RouteId } from '@/src/types/navigation';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: RouteId) => void;
  onSimulateNewLog: () => void;
  pendingApprovalsCount: number;
}

interface PaletteItem {
  id: string;
  group: 'Navigare' | 'Acțiuni';
  label: string;
  description: string;
  keywords: string;
  icon: LucideIcon;
  badge?: string;
  accent?: 'blue' | 'emerald' | 'yellow' | 'red';
  execute: () => void;
}

const ACCENT_ICON_CLASS: Record<NonNullable<PaletteItem['accent']>, string> = {
  blue: 'text-accent-ai-text',
  emerald: 'text-scope-in-text',
  yellow: 'text-approval-text',
  red: 'text-scope-out-text',
};

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onSimulateNewLog,
  pendingApprovalsCount,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const items = useMemo<PaletteItem[]>(
    () => [
      {
        id: 'nav-overview',
        group: 'Navigare',
        label: 'Overview',
        description: 'Command Center, KPI și Activity Feed',
        keywords: 'overview dashboard home kpi command center acasa',
        icon: LayoutDashboard,
        accent: 'blue',
        execute: () => onNavigate('overview'),
      },
      {
        id: 'nav-findings',
        group: 'Navigare',
        label: 'Findings',
        description: 'Vulnerabilități, Traffic Replay și Retest Loop',
        keywords: 'findings vulnerabilities evidence sqli retest traffic replay',
        icon: ShieldAlert,
        accent: 'red',
        execute: () => onNavigate('findings'),
      },
      {
        id: 'nav-approvals',
        group: 'Navigare',
        label: 'Approvals',
        description: 'Interception Gate și Shared Browser Takeover',
        keywords: 'approvals hitl human loop interception gate queue approve deny',
        icon: ShieldCheck,
        accent: 'yellow',
        badge: pendingApprovalsCount > 0 ? `${pendingApprovalsCount} pending` : undefined,
        execute: () => onNavigate('approvals'),
      },
      {
        id: 'nav-settings',
        group: 'Navigare',
        label: 'Settings',
        description: 'LLM Profiles, Budgets, Noise Governor și Security Posture',
        keywords: 'settings configurare sistem llm profiles budgets noise sandbox',
        icon: Settings,
        accent: 'blue',
        execute: () => onNavigate('settings'),
      },
      {
        id: 'nav-graphs',
        group: 'Navigare',
        label: 'Dual Graphs',
        description: 'Vizualizare HUD pentru Asset Graph și Exploration Graph',
        keywords: 'graphs asset exploration hud minimap anchors',
        icon: Network,
        accent: 'emerald',
        execute: () => onNavigate('graphs'),
      },
      {
        id: 'nav-agents',
        group: 'Navigare',
        label: 'Task Execution',
        description: "Planner's Mind și consola Worker Execution",
        keywords: 'tasks agents worker execution planner terminal bash http',
        icon: Activity,
        accent: 'emerald',
        execute: () => onNavigate('agents'),
      },
      {
        id: 'action-simulate-log',
        group: 'Acțiuni',
        label: 'Simulate New Log',
        description: 'Adaugă un log live Bash/HTTP în consola Worker Execution',
        keywords: 'simulate new log terminal stream bash http worker live',
        icon: Terminal,
        accent: 'emerald',
        execute: onSimulateNewLog,
      },
    ],
    [onNavigate, onSimulateNewLog, pendingApprovalsCount],
  );

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) ||
        item.description.toLowerCase().includes(trimmed) ||
        item.keywords.toLowerCase().includes(trimmed) ||
        item.group.toLowerCase().includes(trimmed),
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) =>
          filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length,
        );
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          filteredItems.length === 0
            ? 0
            : (prev - 1 + filteredItems.length) % filteredItems.length,
        );
        return;
      }
      if (event.key === 'Enter' && filteredItems[activeIndex]) {
        event.preventDefault();
        filteredItems[activeIndex].execute();
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, filteredItems, activeIndex, onClose]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLButtonElement>(
      `[data-palette-index="${activeIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) return null;

  const groups: Array<PaletteItem['group']> = ['Navigare', 'Acțiuni'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="SSociety Command Palette"
        onClick={(e) => e.stopPropagation()}
        className="animate-panel-enter w-full max-w-xl overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900/95 shadow-2xl shadow-blue-500/10 backdrop-blur-md"
      >
        {/* Search input header */}
        <div className="flex items-center gap-3 border-b border-slate-700/50 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Caută pagini sau acțiuni SSociety..."
            aria-label="Caută în Command Palette"
            className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Șterge căutarea"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-slate-800 hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden shrink-0 rounded border border-slate-700/70 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted sm:inline-block">
            ESC
          </kbd>
        </div>

        {/* Filtered results */}
        <div ref={listRef} className="max-h-[360px] overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-ink-primary">
                Niciun rezultat pentru &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Încearcă Overview, Findings, Approvals, Settings sau Simulate New Log.
              </p>
            </div>
          ) : (
            groups.map((group) => {
              const groupItems = filteredItems
                .map((item, globalIndex) => ({ item, globalIndex }))
                .filter(({ item }) => item.group === group);

              if (groupItems.length === 0) return null;

              return (
                <div key={group} className="mb-2 last:mb-0">
                  <div className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    {group}
                  </div>
                  <div className="space-y-0.5">
                    {groupItems.map(({ item, globalIndex }) => {
                      const Icon = item.icon;
                      const isActive = globalIndex === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-palette-index={globalIndex}
                          onMouseEnter={() => setActiveIndex(globalIndex)}
                          onClick={() => {
                            item.execute();
                            onClose();
                          }}
                          className={[
                            'flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all duration-150 focus:outline-none',
                            isActive
                              ? 'border-blue-500/40 bg-slate-800/90 text-ink-primary shadow-md shadow-blue-500/15'
                              : 'border-transparent text-ink-secondary hover:bg-slate-800/50 hover:text-ink-primary',
                          ].join(' ')}
                        >
                          <span
                            className={[
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border',
                              isActive
                                ? 'border-slate-600/80 bg-slate-900'
                                : 'border-slate-700/50 bg-slate-900/70',
                            ].join(' ')}
                          >
                            <Icon
                              className={`h-4 w-4 ${item.accent ? ACCENT_ICON_CLASS[item.accent] : 'text-ink-secondary'}`}
                            />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-display text-sm font-semibold text-ink-primary truncate">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span className="rounded border border-yellow-500/35 bg-approval-soft/40 px-1.5 py-0.5 font-mono text-[10px] font-medium text-approval-text whitespace-nowrap">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-ink-muted truncate">{item.description}</p>
                          </div>

                          <CornerDownLeft
                            className={[
                              'h-3.5 w-3.5 shrink-0 transition-opacity',
                              isActive ? 'opacity-90 text-accent-ai-text' : 'opacity-0',
                            ].join(' ')}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer hints & brand attribution */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-700/50 bg-slate-950/60 px-4 py-2.5 text-[11px] text-ink-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-700/70 bg-slate-800/80 px-1 py-0.5 font-mono text-[10px]">
                ↑↓
              </kbd>
              <span>Navighează</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-700/70 bg-slate-800/80 px-1 py-0.5 font-mono text-[10px]">
                ↵
              </kbd>
              <span>Execută</span>
            </span>
          </div>
          <span className="font-medium text-ink-secondary whitespace-nowrap">SSociety Team</span>
        </div>
      </div>
    </div>
  );
}
