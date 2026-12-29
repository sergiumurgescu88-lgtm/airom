import { useMemo, useState } from 'react';
import { Maximize2, Network, RotateCcw } from 'lucide-react';
import { MOCK_COVERAGE_EDGES, MOCK_COVERAGE_NODES } from '@/src/lib/mock-data';
import type { GraphNode, GraphNodeStatus } from '@/src/data/overviewData';

type GraphFilter = 'all' | 'in-scope' | 'critical' | 'pending' | 'out-of-scope';

const STATUS_META: Record<
  GraphNodeStatus,
  { label: string; fill: string; stroke: string; textClass: string; swatchClass: string }
> = {
  'in-scope': {
    label: 'In-Scope',
    fill: '#064e3b',
    stroke: '#10b981',
    textClass: 'text-scope-in-text',
    swatchClass: 'bg-scope-in',
  },
  'ai-active': {
    label: 'AI Active',
    fill: '#172554',
    stroke: '#3b82f6',
    textClass: 'text-accent-ai-text',
    swatchClass: 'bg-accent-ai',
  },
  critical: {
    label: 'Critical',
    fill: '#450a0a',
    stroke: '#ef4444',
    textClass: 'text-scope-out-text',
    swatchClass: 'bg-scope-out',
  },
  pending: {
    label: 'Pending',
    fill: '#422006',
    stroke: '#eab308',
    textClass: 'text-approval-text',
    swatchClass: 'bg-approval-pending',
  },
  'out-of-scope': {
    label: 'Out-of-Scope',
    fill: '#1e293b',
    stroke: '#ef4444',
    textClass: 'text-scope-out-text',
    swatchClass: 'bg-scope-out/70',
  },
};

const FILTER_TABS: { id: GraphFilter; label: string }[] = [
  { id: 'all', label: 'Toate' },
  { id: 'in-scope', label: 'In-Scope' },
  { id: 'critical', label: 'Critical' },
  { id: 'pending', label: 'Pending' },
  { id: 'out-of-scope', label: 'Blocate' },
];

export function CoverageGraphPlaceholder() {
  const [filter, setFilter] = useState<GraphFilter>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('orders');
  const [zoom, setZoom] = useState<number>(1);

  const selectedNode: GraphNode | undefined = useMemo(
    () => MOCK_COVERAGE_NODES.find((node) => node.id === selectedNodeId),
    [selectedNodeId],
  );

  const nodesById = useMemo(() => {
    const map = new Map<string, GraphNode>();
    MOCK_COVERAGE_NODES.forEach((n) => map.set(n.id, n));
    return map;
  }, []);

  const isNodeVisible = (node: GraphNode) => filter === 'all' || node.status === filter;

  return (
    <section
      aria-labelledby="coverage-graph-heading"
      className="flex h-full flex-col overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md transition-all duration-200 hover:border-slate-600/70"
    >
      {/* Header toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-700/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 shrink-0 text-accent-ai-text" />
            <h2
              id="coverage-graph-heading"
              className="font-display text-sm font-semibold text-ink-primary truncate"
            >
              Force-Directed Coverage Graph
            </h2>
          </div>
          <p className="text-xs text-ink-muted">
            Placeholder interactiv · pregătit pentru Cytoscape.js sau React Flow
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Filtru noduri graf"
            className="flex flex-wrap items-center gap-0.5 rounded-md border border-border-subtle bg-canvas p-0.5"
          >
            {FILTER_TABS.map((tab) => {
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
      </div>

      {/* Main Graph Viewport */}
      {/* TODO: Integrare Cytoscape.js sau React Flow pentru graful interactiv force-directed */}
      <div className="relative flex-1 min-h-[340px] overflow-hidden bg-canvas">
        {/* Subtle technical grid */}
        <svg
          className="h-full w-full select-none"
          viewBox="0 0 680 350"
          role="img"
          aria-label="Previzualizare graf acoperire atac SSociety"
        >
          <defs>
            <pattern
              id="ssociety-grid-dots"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1" cy="1" r="0.9" fill="#1e293b" />
            </pattern>
          </defs>
          <rect width="680" height="350" fill="url(#ssociety-grid-dots)" />

          <g
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: '340px 175px',
              transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Edges */}
            {MOCK_COVERAGE_EDGES.map((edge, idx) => {
              const source = nodesById.get(edge.from);
              const target = nodesById.get(edge.to);
              if (!source || !target) return null;

              const bothVisible = isNodeVisible(source) && isNodeVisible(target);
              const connectedToSelected =
                edge.from === selectedNodeId || edge.to === selectedNodeId;

              return (
                <line
                  key={`${edge.from}-${edge.to}-${idx}`}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={
                    connectedToSelected && bothVisible
                      ? '#60a5fa'
                      : edge.dashed
                        ? '#475569'
                        : '#334155'
                  }
                  strokeWidth={connectedToSelected && bothVisible ? 1.8 : 1.2}
                  strokeDasharray={edge.dashed ? '4 4' : undefined}
                  opacity={bothVisible ? (connectedToSelected ? 0.95 : 0.65) : 0.14}
                />
              );
            })}

            {/* Nodes */}
            {MOCK_COVERAGE_NODES.map((node) => {
              const meta = STATUS_META[node.status];
              const visible = isNodeVisible(node);
              const isSelected = node.id === selectedNodeId;

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNodeId(node.id);
                    }
                  }}
                  aria-label={`${node.label} — ${meta.label}`}
                  className="cursor-pointer outline-none"
                  opacity={visible ? 1 : 0.18}
                >
                  {isSelected && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.r + 7}
                      fill="none"
                      stroke={meta.stroke}
                      strokeWidth={1.2}
                      strokeDasharray="3 3"
                      opacity={0.7}
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.r}
                    fill={meta.fill}
                    stroke={meta.stroke}
                    strokeWidth={isSelected ? 2.2 : 1.5}
                  />
                  <text
                    x={node.x}
                    y={node.y + node.r + 15}
                    textAnchor="middle"
                    fill={isSelected ? '#f1f5f9' : '#94a3b8'}
                    fontSize="10.5"
                    fontFamily="JetBrains Mono, ui-monospace, monospace"
                    fontWeight={isSelected ? 600 : 400}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Minimal viewport zoom controls */}
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md border border-border-subtle bg-surface/90 p-1 backdrop-blur">
          <button
            type="button"
            onClick={() => setZoom((z) => (z >= 1.15 ? 1 : 1.15))}
            aria-label={zoom > 1 ? 'Resetează zoom' : 'Mărește graful'}
            title={zoom > 1 ? 'Zoom 100%' : 'Zoom 115%'}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setZoom(1);
              setSelectedNodeId('orders');
            }}
            aria-label="Resetează vizualizarea"
            title="Resetează"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Selected node inspection bar + clean legend */}
      <div className="flex flex-col gap-3 border-t border-border-subtle bg-surface px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        {selectedNode ? (
          <div className="min-w-0 space-y-0.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-ink-primary">
                {selectedNode.label}
              </span>
              <span className="text-ink-muted" aria-hidden="true">
                ·
              </span>
              <span className="text-ink-secondary">{selectedNode.kind}</span>
              <span className="text-ink-muted" aria-hidden="true">
                ·
              </span>
              <span className={`font-medium ${STATUS_META[selectedNode.status].textClass}`}>
                {STATUS_META[selectedNode.status].label}
              </span>
              {selectedNode.endpoints > 0 && (
                <>
                  <span className="text-ink-muted" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-ink-muted">
                    {selectedNode.endpoints} endpoint-uri
                  </span>
                </>
              )}
            </div>
            <p className="text-ink-secondary truncate">{selectedNode.note}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0 text-[11px] text-ink-muted">
          {(['in-scope', 'ai-active', 'critical', 'pending'] as GraphNodeStatus[]).map(
            (key) => (
              <span key={key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className={`h-2 w-2 rounded-[2px] ${STATUS_META[key].swatchClass}`}
                  aria-hidden="true"
                />
                <span>{STATUS_META[key].label}</span>
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
