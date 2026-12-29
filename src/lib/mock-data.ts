/**
 * Centralized ARTEX security mock dataset (single source of truth).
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

/**
 * 1. Global Header & Budget Telemetry
 */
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

/**
 * 2. Realistic Worker Execution logs featuring nmap & nuclei reconnaissance
 *    linked to TASK-042 alongside HTTP Recording Proxy probes.
 */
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

export const MOCK_EXECUTION_TASKS: ExecutionTask[] = EXECUTION_TASKS.map((task) => {
  if (task.id !== 'TASK-042') return task;
  return {
    ...task,
    logs: [...NMAP_NUCLEI_LOGS, ...task.logs],
  };
});

/**
 * 3. Asset Graph Summary (6 focused nodes for quick cross-view reference)
 */
export const MOCK_CORE_ASSET_NODES = ASSET_GRAPH_NODES.slice(0, 6);

/**
 * 4. Unified Exports for every ARTEX dashboard module
 */
export const MOCK_ACTIVITY_EVENTS = INITIAL_ACTIVITY_EVENTS;
export const MOCK_COVERAGE_NODES = COVERAGE_NODES;
export const MOCK_COVERAGE_EDGES = COVERAGE_EDGES;

export {
  ANCHOR_LINKS as MOCK_ANCHOR_LINKS,
  ASSET_GRAPH_EDGES as MOCK_ASSET_GRAPH_EDGES,
  ASSET_GRAPH_NODES as MOCK_ASSET_GRAPH_NODES,
  ASSET_LAYERS as MOCK_ASSET_LAYERS,
  EXPLORATION_GRAPH_EDGES as MOCK_EXPLORATION_GRAPH_EDGES,
  EXPLORATION_GRAPH_NODES as MOCK_EXPLORATION_GRAPH_NODES,
  EXPLORATION_LAYERS as MOCK_EXPLORATION_LAYERS,
  NOISE_PROFILES as MOCK_NOISE_PROFILES,
};

export const MOCK_FINDINGS: FindingRecord[] = INITIAL_FINDINGS;
export const MOCK_SQLI_FINDING: FindingRecord = INITIAL_FINDINGS[0];
export const MOCK_APPROVALS: ApprovalRequest[] = INITIAL_APPROVALS;
export const MOCK_SETTINGS: SettingsState = DEFAULT_SETTINGS;
