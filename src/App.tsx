import ApprovalsQueue from './components/ApprovalsQueue';
import ScopeRules from './components/ScopeRules';
import ToolsDocumentation from './components/ToolsDocumentation';
import { useCallback, useEffect, useState, lazy, Suspense } from 'react';
import { ApprovalsPage } from '@/src/components/ApprovalsPage';
import { CommandPalette } from '@/src/components/CommandPalette';
const DualGraphPage = lazy(() => import('@/src/components/DualGraphPage').then(module => ({ default: module.DualGraphPage })));
import { EngagementsPage } from '@/src/components/EngagementsPage';
import { ProxyTrafficPage } from '@/src/components/ProxyTrafficPage';
const ChatAIPage = lazy(() => import('@/src/components/ChatAIPage').then(module => ({ default: module.ChatAIPage })));
const TargetAnalyzerPage = lazy(() => import('@/src/components/TargetAnalyzerPage').then(module => ({ default: module.TargetAnalyzerPage })));
import { SandboxPolicyPage } from '@/src/components/SandboxPolicyPage';
import { FindingsPage } from '@/src/components/FindingsPage';
import { Header } from '@/src/components/Header';
import { OverviewPage } from '@/src/components/OverviewPage';
import { RoutePlaceholder } from '@/src/components/RoutePlaceholder';
import { SettingsPage } from '@/src/components/SettingsPage';
import { Sidebar } from '@/src/components/Sidebar';
import { Step1BlueprintView } from '@/src/components/Step1BlueprintView';
import { TaskExecutionPage } from '@/src/components/TaskExecutionPage';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import {
  MOCK_APPROVALS,
  MOCK_SETTINGS,
  MOCK_TELEMETRY,
} from '@/src/lib/mock-data';
import type { ApprovalRequest } from '@/src/data/approvalsData';
import type { SettingsState } from '@/src/data/settingsData';
import { SSociety_NAV_ITEMS } from '@/src/data/step1Blueprint';
import type { RouteId, SystemTelemetry } from '@/src/types/navigation';
import type { ActivityEvent } from '@/src/data/overviewData';

function getNowTime(): string {
  return new Date().toLocaleTimeString('ro-RO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<RouteId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [telemetry, setTelemetry] = useState<SystemTelemetry>(MOCK_TELEMETRY);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(MOCK_APPROVALS);
  const [settings, setSettings] = useState<SettingsState>(MOCK_SETTINGS);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [simulatedLogTrigger, setSimulatedLogTrigger] = useState(0);
  const [liveEvents, setLiveEvents] = useState<ActivityEvent[]>([]);

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);


  // === LIVE DATA: SSE + telemetry ===
  useEffect(() => {
    let active = true;
    let eventSource: EventSource | null = null;
    fetch('/api/telemetry').then(r => r.json()).then(data => {
      if (!active) return;
      setTelemetry(prev => ({ ...prev, ...data, llmModel: data.llmModel || prev.llmModel }));
    }).catch(() => console.warn('[SSociety] API telemetry indisponibil'));
    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/sse');
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'telemetry_update') {
            if (!active) return;
            setTelemetry(prev => ({ ...prev, ...data, llmModel: data.llmModel || prev.llmModel }));
          } else if (['worker_log','finding','approval','scope_event'].includes(data.type)) {
            const sev = data.severity === 'critical' ? 'critical' : data.type === 'approval' ? 'approval' : data.type === 'scope_event' ? 'scope' : 'ai';
            const ae: ActivityEvent = {
              id: data.id || 'SSE-' + Date.now(),
              timestamp: data.timestamp || new Date().toISOString(),
              worker: data.worker || 'System',
              message: data.message || data.title || data.action || 'Event',
              target: data.host || data.target || 'N/A',
              detail: data.detail || '',
              severity: sev as any,
              targetRoute: 'overview',
              actionLabel: data.type,
            };
            setLiveEvents(prev => [ae, ...prev].slice(0, 50));
          }
        } catch (e) { console.error('[SSociety] SSE parse error:', e); }
      };
      eventSource.onerror = () => console.warn('[SSociety] SSE deconectat');
    }
    return () => { active = false; if (eventSource) eventSource.close(); };
  }, []);
  // === END LIVE DATA ===
  const handleSimulateNewLog = useCallback(() => {
    setActiveRoute('agents');
    setSimulatedLogTrigger((prev) => prev + 1);
  }, []);

  const currentItem =
    SSociety_NAV_ITEMS.find((item) => item.id === activeRoute) ?? SSociety_NAV_ITEMS[0];

  const pendingApprovalsCount = approvals.filter((item) => item.status === 'pending').length;

  const handleUpdateBudgetLimit = useCallback((nextLimit: number) => {
    setTelemetry((prev) => ({
      ...prev,
      llmBudgetLimitUsd: Math.max(25, Math.min(200, nextLimit)),
    }));
  }, []);

  const handleToggleProxy = useCallback(() => {
    setTelemetry((prev) => ({
      ...prev,
      proxyActive: !prev.proxyActive,
    }));
  }, []);

  const handleChangeSettings = useCallback((next: SettingsState) => {
    setSettings(next);
    const activePrimary = next.providers.find((p) => p.enabled);
    setTelemetry((prev) => ({
      ...prev,
      sandboxEnforced: next.sandboxEnforcement,
      llmModel: activePrimary ? activePrimary.model : prev.llmModel,
    }));
  }, []);

  const handleApprove = useCallback((id: string, modifiedCommand?: string) => {
    setApprovals((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const wasModified = Boolean(modifiedCommand && modifiedCommand !== item.originalCommand);
        return {
          ...item,
          command: modifiedCommand ?? item.command,
          modified: wasModified || item.modified,
          status: 'approved',
          auditTrail: [
            ...item.auditTrail,
            {
              id: `AUD-${Date.now()}`,
              timestamp: getNowTime(),
              actor: 'Operator',
              action: wasModified ? 'Modified & Approved' : 'Approved',
              detail: wasModified
                ? 'Comanda a fost ajustată manual de operator și aprobată pentru execuție în sandbox.'
                : 'Execuția a fost aprobată explicit de operator și trimisă înapoi către worker.',
            },
          ],
        };
      }),
    );
  }, []);

  const handleDeny = useCallback((id: string) => {
    setApprovals((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          status: 'denied',
          auditTrail: [
            ...item.auditTrail,
            {
              id: `AUD-${Date.now()}`,
              timestamp: getNowTime(),
              actor: 'Operator',
              action: 'Denied',
              detail: 'Cererea a fost respinsă definitiv de operator și nu a fost executată.',
            },
          ],
        };
      }),
    );
  }, []);

  const handleToggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const handleOpenMobileMenu = useCallback(() => {
    setMobileMenuOpen(true);
  }, []);

  const handleCloseMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  const handleOpenCommandPalette = useCallback(() => {
    setPaletteOpen(true);
  }, []);

  const handleCloseCommandPalette = useCallback(() => {
    setPaletteOpen(false);
  }, []);

  const handleReturnHome = useCallback(() => {
    setActiveRoute('overview');
  }, []);

  return (
    <div className="flex min-h-screen text-ink-primary animate-fade-in-up">
      <Sidebar
        activeRoute={activeRoute}
        onSelectRoute={setActiveRoute}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebarCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={handleCloseMobileMenu}
        pendingApprovalsCount={pendingApprovalsCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          currentItem={currentItem}
          telemetry={telemetry}
          onUpdateBudgetLimit={handleUpdateBudgetLimit}
          onToggleProxy={handleToggleProxy}
          onOpenMobileMenu={handleOpenMobileMenu}
          onOpenCommandPalette={handleOpenCommandPalette}
        />

        <main className="flex-1 overflow-x-clip">
          <div key={activeRoute} className="animate-fade-in">
            {activeRoute === 'overview' ? (
              <OverviewPage telemetry={telemetry} onNavigate={setActiveRoute} liveEvents={liveEvents} />
            ) : activeRoute === 'graphs' ? (
              <ErrorBoundary moduleName="Dual Graphs">
                <Suspense fallback={<div className="flex h-full w-full items-center justify-center text-ink-muted animate-pulse font-mono text-sm">⏳ Se încarcă modulul...</div>}>
                <DualGraphPage onNavigate={"setActiveRoute"} />
              </Suspense>
              </ErrorBoundary>
            ) : activeRoute === 'proxy' ? (
              <ProxyTrafficPage />
            ) : activeRoute === 'findings' ? (
              <FindingsPage />
            ) : activeRoute === 'approvals' ? (
              <ApprovalsPage
                items={approvals}
                onApprove={handleApprove}
                onDeny={handleDeny}
              />
            ) : activeRoute === 'agents' ? (
              <TaskExecutionPage externalLogTrigger={simulatedLogTrigger} />
            ) : activeRoute === 'sandbox' ? (
              <SandboxPolicyPage />
            ) : activeRoute === 'target' ? (
              <Suspense fallback={<div className="flex h-full w-full items-center justify-center text-ink-muted animate-pulse font-mono text-sm">⏳ Se încarcă modulul...</div>}>
              <TargetAnalyzerPage />
            </Suspense>
            ) : activeRoute === 'chat' ? (
              <Suspense fallback={<div className="flex h-full w-full items-center justify-center text-ink-muted animate-pulse font-mono text-sm">⏳ Se încarcă modulul...</div>}>
              <ChatAIPage />
            </Suspense>
            ) : activeRoute === 'settings' ? (
              <SettingsPage
                settings={settings}
                budgetLimitUsd={telemetry.llmBudgetLimitUsd}
                onChangeSettings={handleChangeSettings}
                onChangeBudgetLimitUsd={handleUpdateBudgetLimit}
              />
            ) : activeRoute === 'engagements' ? (
              <EngagementsPage />
            ) : activeRoute === 'blueprint' ? (
              <Step1BlueprintView />
            ) : activeRoute === 'scope' ? (
              <ScopeRules />
            ) : activeRoute === 'tools' ? (
              <ToolsDocumentation />
            ) : (
              <RoutePlaceholder
                item={currentItem}
                onReturnHome={handleReturnHome}
              />
            )}
          </div>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={handleCloseCommandPalette}
        onNavigate={setActiveRoute}
        onSimulateNewLog={handleSimulateNewLog}
        pendingApprovalsCount={pendingApprovalsCount}
      />
    </div>
  );
}
