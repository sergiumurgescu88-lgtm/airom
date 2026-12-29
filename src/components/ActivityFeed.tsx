import { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bot,
  ChevronDown,
  GlobeLock,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { ActivityRowSkeleton } from '@/src/components/Skeleton';
import type { ActivityEvent, ActivitySeverity } from '@/src/data/overviewData';
import type { RouteId } from '@/src/types/navigation';

interface ActivityFeedProps {
  events: ActivityEvent[];
  onNavigate: (route: RouteId) => void;
  isLoading?: boolean;
}

type FeedFilter = 'all' | 'critical' | 'ai' | 'approval' | 'scope';

const SEVERITY_META: Record<
  ActivitySeverity,
  { label: string; icon: typeof Bot; textClass: string }
> = {
  ai: {
    label: 'AI Agent',
    icon: Bot,
    textClass: 'text-accent-ai-text',
  },
  critical: {
    label: 'Critical',
    icon: ShieldAlert,
    textClass: 'text-scope-out-text',
  },
  approval: {
    label: 'Approval',
    icon: UserCheck,
    textClass: 'text-approval-text',
  },
  scope: {
    label: 'In-Scope',
    icon: Activity,
    textClass: 'text-scope-in-text',
  },
  blocked: {
    label: 'Blocked',
    icon: GlobeLock,
    textClass: 'text-scope-out-text',
  },
};

const FEED_FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'all', label: 'Toate' },
  { id: 'critical', label: 'Critical' },
  { id: 'ai', label: 'AI' },
  { id: 'approval', label: 'Aprobări' },
  { id: 'scope', label: 'Scope' },
];

export function ActivityFeed({
  events,
  onNavigate,
  isLoading = false,
}: ActivityFeedProps) {
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(events[0]?.id ?? null);

  const filteredEvents = events.filter((event) => {
    if (filter === 'all') return true;
    if (filter === 'scope') return event.severity === 'scope' || event.severity === 'blocked';
    return event.severity === filter;
  });

  return (
    <section
      aria-labelledby="activity-feed-heading"
      className="flex h-full flex-col overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md transition-all duration-200 hover:border-slate-600/70"
    >
      {/* Header */}
      <div className="space-y-3 border-b border-slate-700/50 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="h-4 w-4 shrink-0 text-scope-in-text" />
            <h2
              id="activity-feed-heading"
              className="font-display text-sm font-semibold text-ink-primary truncate"
            >
              Activitate Recentă
            </h2>
          </div>
          <span className="font-mono text-xs tabular-nums text-ink-muted shrink-0">
            {filteredEvents.length} evenimente
          </span>
        </div>

        {/* Interactive segmented filter */}
        <div
          role="tablist"
          aria-label="Filtru activitate recentă"
          className="flex flex-wrap items-center gap-0.5 rounded-md border border-border-subtle bg-canvas p-0.5"
        >
          {FEED_FILTERS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={[
                  'rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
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

      {/* Event list */}
      <div className="flex-1 divide-y divide-border-subtle overflow-y-auto max-h-[470px]">
        {isLoading ? (
          <>
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
            <ActivityRowSkeleton />
          </>
        ) : filteredEvents.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-sm font-medium text-ink-primary">
              Niciun eveniment în categoria selectată
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="text-xs font-medium text-accent-ai-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai rounded px-2 py-1"
            >
              Arată toate evenimentele
            </button>
          </div>
        ) : (
          filteredEvents.map((event) => {
            const meta = SEVERITY_META[event.severity];
            const Icon = meta.icon;
            const expanded = expandedId === event.id;

            return (
              <div
                key={event.id}
                className="transition-colors duration-150 hover:bg-surface-elevated"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : event.id)}
                  aria-expanded={expanded}
                  className="flex w-full items-start gap-3 px-5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ai"
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${meta.textClass}`}
                    strokeWidth={1.9}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[13px] leading-snug text-ink-primary">
                      <span className="font-semibold">{event.worker}</span>{' '}
                      <span className="text-ink-secondary">{event.message}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className={`font-medium ${meta.textClass}`}>{meta.label}</span>
                      <span className="text-ink-muted" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-ink-muted truncate max-w-[200px]">
                        {event.target}
                      </span>
                      <span className="text-ink-muted" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-ink-muted">
                        {event.timestamp}
                      </span>
                    </div>
                  </div>

                  <ChevronDown
                    className={[
                      'mt-0.5 h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150',
                      expanded ? 'rotate-180 text-ink-primary' : '',
                    ].join(' ')}
                  />
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-border-subtle/70 bg-canvas/50 px-5 py-3 pl-12 text-xs">
                    <p className="leading-relaxed text-ink-secondary">{event.detail}</p>
                    <button
                      type="button"
                      onClick={() => onNavigate(event.targetRoute)}
                      className="inline-flex items-center gap-1 font-medium text-accent-ai-text transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai rounded"
                    >
                      <span>{event.actionLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
