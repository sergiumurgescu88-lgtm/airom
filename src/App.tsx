import { useState } from 'react';
import { ApprovalsPage } from '@/src/components/ApprovalsPage';
import { DualGraphPage } from '@/src/components/DualGraphPage';
import { FindingsPage } from '@/src/components/FindingsPage';
import { Header } from '@/src/components/Header';
import { OverviewPage } from '@/src/components/OverviewPage';
import { RoutePlaceholder } from '@/src/components/RoutePlaceholder';
import { SettingsPage } from '@/src/components/SettingsPage';
import { Sidebar } from '@/src/components/Sidebar';
import { Step1BlueprintView } from '@/src/components/Step1BlueprintView';
import { TaskExecutionPage } from '@/src/components/TaskExecutionPage';
import {
  MOCK_APPROVALS,
  MOCK_SETTINGS,
  MOCK_TELEMETRY,
} from '@/src/lib/mock-data';
import type { ApprovalRequest } from '@/src/data/approvalsData';
import type { SettingsState } from '@/src/data/settingsData';
import { ARTEX_NAV_ITEMS } from '@/src/data/step1Blueprint';
import type { RouteId, SystemTelemetry } from '@/src/types/navigation';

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

  const currentItem =
    ARTEX_NAV_ITEMS.find((item) => item.id === activeRoute) ?? ARTEX_NAV_ITEMS[0];

  const pendingApprovalsCount = approvals.filter((item) => item.status === 'pending').length;

  const handleUpdateBudgetLimit = (nextLimit: number) => {
    setTelemetry((prev) => ({
      ...prev,
      llmBudgetLimitUsd: Math.max(25, Math.min(200, nextLimit)),
    }));
  };

  const handleToggleProxy = () => {
    setTelemetry((prev) => ({
      ...prev,
      proxyActive: !prev.proxyActive,
    }));
  };

  const handleChangeSettings = (next: SettingsState) => {
    setSettings(next);
    const activePrimary = next.providers.find((p) => p.enabled);
    setTelemetry((prev) => ({
      ...prev,
      sandboxEnforced: next.sandboxEnforcement,
      llmModel: activePrimary ? activePrimary.model : prev.llmModel,
    }));
  };

  const handleApprove = (id: string, modifiedCommand?: string) => {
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
  };

  const handleDeny = (id: string) => {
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
  };

  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      <Sidebar
        activeRoute={activeRoute}
        onSelectRoute={setActiveRoute}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        pendingApprovalsCount={pendingApprovalsCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          currentItem={currentItem}
          telemetry={telemetry}
          onUpdateBudgetLimit={handleUpdateBudgetLimit}
          onToggleProxy={handleToggleProxy}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-x-clip">
          <div key={activeRoute} className="animate-fade-in">
            {activeRoute === 'overview' ? (
              <OverviewPage telemetry={telemetry} onNavigate={setActiveRoute} />
            ) : activeRoute === 'graphs' ? (
              <DualGraphPage onNavigate={setActiveRoute} />
            ) : activeRoute === 'findings' ? (
              <FindingsPage />
            ) : activeRoute === 'approvals' ? (
              <ApprovalsPage
                items={approvals}
                onApprove={handleApprove}
                onDeny={handleDeny}
              />
            ) : activeRoute === 'agents' ? (
              <TaskExecutionPage />
            ) : activeRoute === 'settings' ? (
              <SettingsPage
                settings={settings}
                budgetLimitUsd={telemetry.llmBudgetLimitUsd}
                onChangeSettings={handleChangeSettings}
                onChangeBudgetLimitUsd={handleUpdateBudgetLimit}
              />
            ) : activeRoute === 'blueprint' ? (
              <Step1BlueprintView />
            ) : (
              <RoutePlaceholder
                item={currentItem}
                onReturnHome={() => setActiveRoute('overview')}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
