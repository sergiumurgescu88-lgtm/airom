import type { LucideIcon } from 'lucide-react';

export type RouteId =
  | 'overview'
  | 'blueprint'
  | 'engagements'
  | 'scope'
  | 'graphs'
  | 'agents'
  | 'approvals'
  | 'proxy'
  | 'findings'
  | 'sandbox'
  | 'tools'
  | 'target'
  | 'chat'
  | 'settings';

export type NavGroup = 'Platform' | 'Operations' | 'Governance';

export interface NavItem {
  id: RouteId;
  label: string;
  path: string;
  group: NavGroup;
  icon: LucideIcon;
  pendingCount?: number;
  plannedStep: string;
  summary: string;
}

export interface SystemTelemetry {
  sandboxEnforced: boolean;
  sandboxProfile: string;
  sandboxNetworkPolicy: string;
  proxyActive: boolean;
  proxyListenAddr: string;
  proxyCapturedRequests: number;
  llmBudgetUsedUsd: number;
  llmBudgetLimitUsd: number;
  llmModel: string;
}
