/**
 * Centralized SSociety security mock dataset (single source of truth).
 * Populates Overview, Task Execution, Dual Graphs, Findings & Evidence,
 * Approvals Queue, and Settings views consistently.
 */

import { INITIAL_APPROVALS, type ApprovalRequest } from '@/src/data/approvalsData';
import { INITIAL_FINDINGS, type FindingRecord } from '@/src/data/findingsData';
import {
  ANCHOR_LINKS,
  ASSET_GRAPH_EDGES,
  ASSET_GRAPH_NODES,
  ASSET_LAYERS,
  EXPLORATION_GRAPH_EDGES,
  EXPLORATION_GRAPH_NODES,
  EXPLORATION_LAYERS,
} from '@/src/data/mock-graph-data';
import {
  COVERAGE_EDGES,
  COVERAGE_NODES,
  INITIAL_ACTIVITY_EVENTS,
} from '@/src/data/overviewData';
import {
  DEFAULT_SETTINGS,
  NOISE_PROFILES,
  type SettingsState,
} from '@/src/data/settingsData';
import {
  EXECUTION_TASKS,
  type ExecutionTask,
  type WorkerCommandLog,
} from '@/src/data/taskExecutionData';
import type { SystemTelemetry } from '@/src/types/navigation';

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_TELEMETRY: SystemTelemetry = {
  sandboxEnforced: true,
  sandboxProfile: 'seccomp-strict / rootless',
  sandboxNetworkPolicy: 'Allowlist In-Scope CIDR only',
  proxyActive: true,
  proxyListenAddr: '127.0.0.1:8088',
  proxyCapturedRequests: 1428,
  llmBudgetUsedUsd: 42.5,
  llmBudgetLimitUsd: 100,
  llmModel: 'claude-sonnet-4',
};

const NMAP_NUCLEI_LOGS: WorkerCommandLog[] = [
  {
    id: 'LOG-099',
    stepId: 'S-01',
    timestamp: '02:13:58',
    protocol: 'bash',
    command:
      'nmap -sV --top-ports 20 -Pn --reason api.corp.internal | head -n 14',
    meta: 'Sandbox · seccomp-strict (recon)',
    exitOrStatus: 'exit 0 · 2.1s',
    untrustedOutput: `Starting Nmap 7.95 ( https://nmap.org ) at 2026-12-29 02:13 UTC\nPORT    STATE SERVICE  REASON         VERSION\n80/tcp  open  http     syn-ack ttl 64 nginx 1.26.2 (redirect -> 443)\n443/tcp open  ssl/http syn-ack ttl 64 nginx 1.26.2 (TLSv1.3)\n8080/tcp closed http-proxy reset ttl 64`,
  },
  {
    id: 'LOG-100',
    stepId: 'S-01',
    timestamp: '02:14:06',
    protocol: 'bash',
    command:
      'nuclei -u https://api.corp.internal/v2/orders -t http/vulnerabilities/generic/error-based-sql-injection.yaml -proxy http://127.0.0.1:8088 -silent',
    meta: 'Recording Proxy · Nuclei template',
    exitOrStatus: 'exit 0 · 1.4s',
    untrustedOutput: `[error-based-sql-injection] [http] [critical] https://api.corp.internal/v2/orders?filter=status:open'\nmatched-at: query-param(filter) · evidence="query parser warning near token --"`,
    truncatedNote:
      'Rezultat brut din nuclei: verificat ulterior prin probe manuale Read-Only (vezi FND-001).',
  },
];

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_EXECUTION_TASKS: ExecutionTask[] = EXECUTION_TASKS.map((task) => {
  if (task.id !== 'TASK-042') return task;
  return {
    ...task,
    logs: [...NMAP_NUCLEI_LOGS, ...task.logs],
  };
});

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_CORE_ASSET_NODES = ASSET_GRAPH_NODES.slice(0, 6);

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_ACTIVITY_EVENTS = INITIAL_ACTIVITY_EVENTS;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_COVERAGE_NODES = COVERAGE_NODES;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_COVERAGE_EDGES = COVERAGE_EDGES;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_ANCHOR_LINKS = ANCHOR_LINKS;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_ASSET_GRAPH_EDGES = ASSET_GRAPH_EDGES;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_ASSET_GRAPH_NODES = ASSET_GRAPH_NODES;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_ASSET_LAYERS = ASSET_LAYERS;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_EXPLORATION_GRAPH_EDGES = EXPLORATION_GRAPH_EDGES;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_EXPLORATION_GRAPH_NODES = EXPLORATION_GRAPH_NODES;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_EXPLORATION_LAYERS = EXPLORATION_LAYERS;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_NOISE_PROFILES = NOISE_PROFILES;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_FINDINGS: FindingRecord[] = INITIAL_FINDINGS;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_SQLI_FINDING: FindingRecord = INITIAL_FINDINGS[0];

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_APPROVALS: ApprovalRequest[] = INITIAL_APPROVALS;

// MOCK DATA: Fallback explicit până la integrarea API-ului real Go.
export const MOCK_SETTINGS: SettingsState = DEFAULT_SETTINGS;
