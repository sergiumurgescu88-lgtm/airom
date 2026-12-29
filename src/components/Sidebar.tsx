import { ChevronLeft, ChevronRight, Shield, X } from 'lucide-react';
import { SSociety_NAV_ITEMS } from '@/src/data/step1Blueprint';
import type { NavGroup, RouteId } from '@/src/types/navigation';

interface SidebarProps {
  activeRoute: RouteId;
  onSelectRoute: (route: RouteId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingApprovalsCount: number;
}

const NAV_GROUPS: NavGroup[] = ['Platform', 'Operations', 'Governance'];

export function Sidebar({
  activeRoute,
  onSelectRoute,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  pendingApprovalsCount,
}: SidebarProps) {
  const handleSelect = (route: RouteId) => {
    onSelectRoute(route);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-canvas/80 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Desktop + Mobile drawer aside */}
      <aside
        aria-label="Navigație principală SSociety"
        className={[
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-700/50 bg-slate-900/80 backdrop-blur-md transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] lg:static lg:z-auto lg:translate-x-0',
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full w-64',
          collapsed ? 'lg:w-[72px]' : 'lg:w-64',
        ].join(' ')}
      >
        {/* Brand row */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-700/50 px-4">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className={[
              'flex min-w-0 items-center gap-2.5 rounded-md py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
              collapsed ? 'lg:mx-auto' : '',
            ].join(' ')}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-blue-500/40 bg-slate-900/90 text-accent-ai-text shadow-md shadow-blue-500/20">
              <Shield className="h-4 w-4" strokeWidth={2} />
            </span>
            <span
              className={[
                'font-display text-base font-bold tracking-tight text-ink-primary whitespace-nowrap',
                collapsed ? 'lg:hidden' : '',
              ].join(' ')}
            >
              SSociety
            </span>
          </button>

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Extinde sidebar-ul' : 'Restrânge sidebar-ul'}
            title={collapsed ? 'Extinde' : 'Restrânge'}
            className={[
              'hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai lg:inline-flex',
              collapsed ? 'lg:hidden' : '',
            ].join(' ')}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Închide meniul"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_GROUPS.map((group) => {
            const items = SSociety_NAV_ITEMS.filter((item) => item.group === group);
            return (
              <div key={group} className="space-y-1">
                <div
                  className={[
                    'px-3 pb-1.5 text-xs font-medium text-ink-muted whitespace-nowrap',
                    collapsed ? 'lg:hidden' : '',
                  ].join(' ')}
                >
                  {group}
                </div>

                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      className={[
                        'flex w-full min-h-[40px] items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai whitespace-nowrap',
                        isActive
                          ? 'border-blue-500/35 bg-slate-800/80 text-ink-primary shadow-md shadow-blue-500/20'
                          : 'border-transparent text-ink-secondary hover:border-slate-700/50 hover:bg-slate-800/50 hover:text-ink-primary',
                        collapsed ? 'lg:justify-center lg:px-0' : '',
                      ].join(' ')}
                    >
                      <Icon
                        className={[
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-accent-ai-text' : 'text-ink-muted',
                        ].join(' ')}
                        strokeWidth={1.9}
                      />

                      <span className={['truncate', collapsed ? 'lg:hidden' : ''].join(' ')}>
                        {item.label}
                      </span>

                      {(() => {
                        const badgeCount =
                          item.id === 'approvals'
                            ? pendingApprovalsCount
                            : (item.pendingCount ?? 0);
                        if (badgeCount <= 0) return null;
                        return (
                          <span
                            className={[
                              'ml-auto font-mono text-xs font-medium tabular-nums text-approval-text',
                              collapsed ? 'lg:hidden' : '',
                            ].join(' ')}
                            aria-label={`${badgeCount} aprobări în așteptare`}
                          >
                            {badgeCount}
                          </span>
                        );
                      })()}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom collapse restore trigger when collapsed on desktop */}
        {collapsed && (
          <div className="hidden shrink-0 border-t border-slate-700/50 p-3 lg:flex lg:justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Extinde sidebar-ul"
              title="Extinde sidebar-ul"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-secondary transition-all duration-200 hover:bg-slate-800/70 hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Quiet operator footer (no fake telemetry) */}
        <div
          className={[
            'shrink-0 border-t border-slate-700/50 px-4 py-3 text-xs text-ink-muted',
            collapsed ? 'lg:hidden' : '',
          ].join(' ')}
        >
          <p className="font-medium text-ink-secondary whitespace-nowrap truncate">
            SSociety Security Console
          </p>
          <p className="mt-0.5 whitespace-nowrap truncate">SSociety Team</p>
        </div>
      </aside>
    </>
  );
}
