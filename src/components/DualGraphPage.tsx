import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, GitBranch, Layers, Link2, Map as MapIcon, RotateCcw, X } from 'lucide-react';
import {
  MOCK_ANCHOR_LINKS as ANCHOR_LINKS,
  MOCK_ASSET_GRAPH_EDGES as ASSET_GRAPH_EDGES,
  MOCK_ASSET_GRAPH_NODES as ASSET_GRAPH_NODES,
  MOCK_ASSET_LAYERS as ASSET_LAYERS,
  MOCK_EXPLORATION_GRAPH_EDGES as EXPLORATION_GRAPH_EDGES,
  MOCK_EXPLORATION_GRAPH_NODES as EXPLORATION_GRAPH_NODES,
  MOCK_EXPLORATION_LAYERS as EXPLORATION_LAYERS,
} from '@/src/lib/mock-data';
import type {
  AnchorLink,
  GraphNodeRecord,
  ScopeState,
} from '@/src/data/mock-graph-data';
import type { RouteId } from '@/src/types/navigation';

type GraphTab = 'asset' | 'exploration';
type ScopeFilter = 'all' | ScopeState;

interface DualGraphPageProps {
  onNavigate: (route: RouteId) => void;
}

const NODE_WIDTH = 166;
const NODE_HEIGHT = 58;
const ANCHOR_PANEL_X = 965;
const ANCHOR_NODE_WIDTH = 178;
const ANCHOR_NODE_HEIGHT = 44;

function getScopeStyle(scope: ScopeState) {
  return scope === 'in-scope'
    ? {
        fill: '#064e3b',
        stroke: '#10b981',
        textClass: 'text-scope-in-text',
        label: 'In-Scope',
      }
    : {
        fill: '#450a0a',
        stroke: '#ef4444',
        textClass: 'text-scope-out-text',
        label: 'Out-of-Scope',
      };
}

export const DualGraphPage = memo(function DualGraphPage({ onNavigate }: DualGraphPageProps) {
  const [activeTab, setActiveTab] = useState<GraphTab>('asset');
  const [graphData, setGraphData] = useState<any>(null);
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [showAnchors, setShowAnchors] = useState<boolean>(true);
  const [showMinimap, setShowMinimap] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('ep-orders');


  // Fetch graph data real din backend
  useEffect(() => {
    fetch('/api/graphs')
      .then(r => r.json())
      .then(data => setGraphData(data))
      .catch(() => setGraphData(null));
  }, []);

  const primaryNodes = graphData
    ? (activeTab === 'asset' ? graphData.assetNodes : graphData.explorationNodes)
    : (activeTab === 'asset' ? ASSET_GRAPH_NODES : EXPLORATION_GRAPH_NODES);
  const primaryEdges = graphData
    ? (activeTab === 'asset' ? graphData.assetEdges : graphData.explorationEdges)
    : (activeTab === 'asset' ? ASSET_GRAPH_EDGES : EXPLORATION_GRAPH_EDGES);
  const primaryLayers = graphData
    ? (activeTab === 'asset' ? (graphData.assetLayers || []) : (graphData.explorationLayers || []))
    : (activeTab === 'asset' ? ASSET_LAYERS : EXPLORATION_LAYERS);

  const counterpartNodes = graphData
    ? (activeTab === 'asset' ? graphData.explorationNodes : graphData.assetNodes)
    : (activeTab === 'asset' ? EXPLORATION_GRAPH_NODES : ASSET_GRAPH_NODES);

  const primaryById = useMemo(() => {
    const map = new Map<string, GraphNodeRecord>();
    primaryNodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [primaryNodes]);

  const counterpartById = useMemo(() => {
    const map = new Map<string, GraphNodeRecord>();
    counterpartNodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [counterpartNodes]);

  // Unique counterpart nodes referenced by anchors for the active tab
  const anchoredCounterparts = useMemo(() => {
    const ids = new Set<string>();
    graphData?.anchorLinks || graphData?.anchorLinks || ANCHOR_LINKS.forEach((link) => {
      ids.add(activeTab === 'asset' ? link.explorationNodeId : link.assetNodeId);
    });
    return Array.from(ids)
      .map((id) => counterpartById.get(id))
      .filter((item): item is GraphNodeRecord => Boolean(item));
  }, [activeTab, counterpartById]);

  const counterpartSlotY = useMemo(() => {
    const map = new Map<string, number>();
    const total = Math.max(1, anchoredCounterparts.length);
    const usableHeight = 320;
    const startY = 64;
    const step = total > 1 ? usableHeight / (total - 1) : 0;
    anchoredCounterparts.forEach((node, idx) => {
      map.set(node.id, startY + idx * step);
    });
    return map;
  }, [anchoredCounterparts]);

  const selectedNode =
    primaryById.get(selectedNodeId) ??
    primaryNodes.find((n) => n.data.scope === 'in-scope') ??
    primaryNodes[0];

  const relatedAnchors: AnchorLink[] = useMemo(() => {
    if (!selectedNode) return [];
    return graphData?.anchorLinks || graphData?.anchorLinks || ANCHOR_LINKS.filter((link) =>
      activeTab === 'asset'
        ? link.assetNodeId === selectedNode.id
        : link.explorationNodeId === selectedNode.id,
    );
  }, [activeTab, selectedNode]);

  const isNodeVisible = useCallback(
    (node: GraphNodeRecord) => scopeFilter === 'all' || node.data.scope === scopeFilter,
    [scopeFilter],
  );

  const handleSwitchTab = useCallback((tab: GraphTab, nextFocusNodeId?: string) => {
    setActiveTab(tab);
    if (nextFocusNodeId) {
      setSelectedNodeId(nextFocusNodeId);
    } else {
      setSelectedNodeId(tab === 'asset' ? 'ep-orders' : 'find-sqli');
    }
  }, []);

  const handleSelectNode = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
  }, []);

  const handleResetGraph = useCallback(() => {
    setScopeFilter('all');
    setShowAnchors(true);
    setSelectedNodeId(activeTab === 'asset' ? 'ep-orders' : 'find-sqli');
  }, [activeTab]);

  const handleToggleAnchors = useCallback(() => {
    setShowAnchors((prev) => !prev);
  }, []);

  const handleToggleMinimap = useCallback(() => {
    setShowMinimap((prev) => !prev);
  }, []);

  const handleOpenLinkedTask = useCallback(() => {
    onNavigate('agents');
  }, [onNavigate]);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono text-ink-secondary">/graphs</span>
            <span aria-hidden="true">·</span>
            <span>Dual-Graph Architecture</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
            Corelare Asset &amp; Exploration Graph
          </h1>
          <p className="text-sm text-ink-secondary">
            Liniile punctate (<span className="text-accent-ai-text font-medium">Anchors</span>) leagă cauzal nodurile din Exploration Graph de asset-urile țintă din Asset Graph.
          </p>
        </div>

        {/* Main 2-tab switcher: Asset Graph | Exploration Graph */}
        <div
          role="tablist"
          aria-label="Tip graf SSociety"
          className="flex items-center gap-1 rounded-lg border border-border-subtle bg-surface p-1 shrink-0 self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'asset'}
            onClick={() => handleSwitchTab('asset')}
            className={[
              'inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
              activeTab === 'asset'
                ? 'bg-surface-hover text-ink-primary'
                : 'text-ink-muted hover:text-ink-primary',
            ].join(' ')}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Asset Graph</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'exploration'}
            onClick={() => handleSwitchTab('exploration')}
            className={[
              'inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
              activeTab === 'exploration'
                ? 'bg-surface-hover text-ink-primary'
                : 'text-ink-muted hover:text-ink-primary',
            ].join(' ')}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Exploration Graph</span>
          </button>
        </div>
      </div>

      {/* Canvas Container */}
      <section className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-700/50 px-5 py-3.5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {/* Scope Filter */}
            <div
              role="tablist"
              aria-label="Filtru scope noduri"
              className="flex items-center gap-0.5 rounded-md border border-border-subtle bg-canvas p-0.5"
            >
              {(
                [
                  { id: 'all', label: 'Toate' },
                  { id: 'in-scope', label: 'In-Scope' },
                  { id: 'out-of-scope', label: 'Out-of-Scope' },
                ] as { id: ScopeFilter; label: string }[]
              ).map((item) => {
                const active = scopeFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setScopeFilter(item.id)}
                    className={[
                      'rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                      active
                        ? 'bg-surface-hover text-ink-primary'
                        : 'text-ink-muted hover:text-ink-primary',
                    ].join(' ')}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Anchors toggle */}
            <button
              type="button"
              onClick={handleToggleAnchors}
              aria-pressed={showAnchors}
              className={[
                'inline-flex h-8 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                showAnchors
                  ? 'border-accent-ai/60 bg-accent-ai-soft/50 text-accent-ai-text'
                  : 'border-border-subtle bg-canvas text-ink-muted hover:text-ink-primary',
              ].join(' ')}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Anchors ({graphData?.anchorLinks || graphData?.anchorLinks || ANCHOR_LINKS.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-scope-in" aria-hidden="true" />
              <span>In-Scope</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-scope-out" aria-hidden="true" />
              <span>Out-of-Scope</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-5 border-t-2 border-dashed border-accent-ai-text"
                aria-hidden="true"
              />
              <span>Anchor cauzal</span>
            </span>
            <button
              type="button"
              onClick={handleResetGraph}
              aria-label="Resetează filtrele grafului"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-muted hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Graph Canvas — React Flow compatible HUD node/edge architecture */}
        {/* TODO: Integrare directă <ReactFlow nodes={primaryNodes} edges={primaryEdges} /> */}
        <div className="relative bg-canvas">
          <div className="overflow-x-auto pb-2 sm:pb-0">
          <div className="absolute inset-0 energy-grid pointer-events-none" />
      <div className="absolute inset-0 energy-grid" />
      <svg
            className="min-w-[980px] w-full select-none"
            viewBox={showAnchors ? '0 0 1165 505' : '0 0 885 505'}
            role="img"
            aria-label={
              activeTab === 'asset'
                ? 'Asset Graph: Company -> Root Domain -> Subdomain -> Endpoint'
                : 'Exploration Graph: Goal -> Intent -> Fact -> Finding'
            }
          >
            <defs>
              <pattern
                id="dual-graph-dots"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1" cy="1" r="0.9" fill="#1e293b" />
              </pattern>
            </defs>
            <rect
              width={showAnchors ? 1165 : 885}
              height={505}
              fill="url(#dual-graph-dots)"
            />

            {/* Layer Column Headers */}
            {primaryLayers.map((layerName, index) => {
              const xCenters = [90, 305, 525, 755];
              return (
                <text
                  key={layerName}
                  x={xCenters[index]}
                  y={30}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="11"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  fontWeight={500}
                >
                  {layerName}
                </text>
              );
            })}

            {showAnchors && (
              <>
                <line
                  x1={862}
                  y1={20}
                  x2={862}
                  y2={405}
                  stroke="#1e293b"
                  strokeWidth={1}
                />
                <text
                  x={ANCHOR_PANEL_X + 75}
                  y={30}
                  textAnchor="middle"
                  fill="#60a5fa"
                  fontSize="11"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  fontWeight={500}
                >
                  {activeTab === 'asset'
                    ? 'Anchored Exploration'
                    : 'Anchored Assets'}
                </text>
              </>
            )}

            {/* Primary Hierarchy Edges */}
            {primaryEdges.map((edge) => {
              const source = primaryById.get(edge.source);
              const target = primaryById.get(edge.target);
              if (!source || !target) return null;

              const visible = isNodeVisible(source) && isNodeVisible(target);
              const connected =
                edge.source === selectedNode?.id || edge.target === selectedNode?.id;

              const x1 = source.position.x + NODE_WIDTH / 2;
              const y1 = source.position.y;
              const x2 = target.position.x - NODE_WIDTH / 2;
              const y2 = target.position.y;
              const midX = (x1 + x2) / 2;

              return (
                <path
                  key={edge.id}
                  d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={
                    connected && visible
                      ? target.data.scope === 'in-scope'
                        ? '#10b981'
                        : '#ef4444'
                      : '#334155'
                  }
                  strokeWidth={connected && visible ? 2 : 1.3}
                  opacity={visible ? (connected ? 0.95 : 0.65) : 0.14}
                />
              );
            })}

            {/* Dotted ANCHOR Lines linking Exploration <-> Asset nodes */}
            {showAnchors &&
              graphData?.anchorLinks || graphData?.anchorLinks || ANCHOR_LINKS.map((link) => {
                const primaryId =
                  activeTab === 'asset' ? link.assetNodeId : link.explorationNodeId;
                const counterpartId =
                  activeTab === 'asset' ? link.explorationNodeId : link.assetNodeId;

                const pNode = primaryById.get(primaryId);
                const cy = counterpartSlotY.get(counterpartId);
                if (!pNode || cy === undefined) return null;

                const isHighlighted = primaryId === selectedNode?.id;
                const visible = isNodeVisible(pNode);

                const x1 = pNode.position.x + NODE_WIDTH / 2;
                const y1 = pNode.position.y;
                const x2 = ANCHOR_PANEL_X - 18;
                const y2 = cy;
                const ctrlX = (x1 + x2) / 2;

                return (
                  <g key={link.id} opacity={visible ? (isHighlighted ? 1 : 0.45) : 0.08}>
                    <path
                      d={`M ${x1} ${y1} C ${ctrlX} ${y1}, ${ctrlX} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke={link.scope === 'in-scope' ? '#60a5fa' : '#f87171'}
                      strokeWidth={isHighlighted ? 2.1 : 1.35}
                      strokeDasharray="7 5"
                      className="animate-anchor-flow"
                    />
                    <circle
                      cx={x2}
                      cy={y2}
                      r={isHighlighted ? 3.8 : 2.6}
                      fill={link.scope === 'in-scope' ? '#60a5fa' : '#f87171'}
                      className={isHighlighted ? 'animate-pulse' : undefined}
                    />
                  </g>
                );
              })}

            {/* Primary Graph Nodes (HUD style) */}
            {primaryNodes.map((node) => {
              const style = getScopeStyle(node.data.scope);
              const visible = isNodeVisible(node);
              const isSelected = node.id === selectedNode?.id;
              const isInScope = node.data.scope === 'in-scope';
              const x = node.position.x - NODE_WIDTH / 2;
              const y = node.position.y - NODE_HEIGHT / 2;
              const nodeOpacity = !visible ? 0.16 : isInScope ? 1 : 0.72;

              return (
                <g
                  key={node.id}
                  onClick={() => handleSelectNode(node.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectNode(node.id);
                    }
                  }}
                  aria-label={`${node.data.label} (${node.data.layer}, ${style.label})`}
                  className="cursor-pointer outline-none"
                  opacity={nodeOpacity}
                >
                  {/* In-Scope: discrete pulsing outer emerald ring with green shadow */}
                  {isInScope && visible && (
                    <rect
                      x={x - 5}
                      y={y - 5}
                      width={NODE_WIDTH + 10}
                      height={NODE_HEIGHT + 10}
                      rx={11}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth={isSelected ? 1.8 : 1.1}
                      opacity={isSelected ? 0.9 : 0.55}
                      className="animate-pulse hud-inscope-ring"
                    />
                  )}

                  {/* Selected focus halo for Out-of-Scope nodes */}
                  {!isInScope && isSelected && (
                    <rect
                      x={x - 5}
                      y={y - 5}
                      width={NODE_WIDTH + 10}
                      height={NODE_HEIGHT + 10}
                      rx={11}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth={1.3}
                      strokeDasharray="6 4" className="edge-flow"
                      opacity={0.85}
                    />
                  )}

                  {/* Node body: solid emerald for In-Scope, dashed red for Out-of-Scope */}
                  <rect
                    x={x}
                    y={y}
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    rx={8}
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth={isSelected ? 2 : 1.4}
                    strokeDasharray={isInScope ? undefined : '6 4'}
                  />
                  <text
                    x={node.position.x}
                    y={node.position.y - 5}
                    textAnchor="middle"
                    fill="#f1f5f9"
                    fontSize="11.5"
                    fontFamily="JetBrains Mono, ui-monospace, monospace"
                    fontWeight={600}
                  >
                    {node.data.label}
                  </text>
                  <text
                    x={node.position.x}
                    y={node.position.y + 13}
                    textAnchor="middle"
                    fill={isInScope ? '#a7f3d0' : '#fecaca'}
                    fontSize="10"
                    fontFamily="Public Sans, system-ui, sans-serif"
                  >
                    {node.data.subtitle}
                  </text>
                </g>
              );
            })}

            {/* Anchored Counterpart Nodes Strip on Right */}
            {showAnchors &&
              anchoredCounterparts.map((cNode) => {
                const cy = counterpartSlotY.get(cNode.id);
                if (cy === undefined) return null;

                const isLinkedToSelected = graphData?.anchorLinks || graphData?.anchorLinks || ANCHOR_LINKS.some((link) =>
                  activeTab === 'asset'
                    ? link.assetNodeId === selectedNode?.id &&
                      link.explorationNodeId === cNode.id
                    : link.explorationNodeId === selectedNode?.id &&
                      link.assetNodeId === cNode.id,
                );
                const cStyle = getScopeStyle(cNode.data.scope);
                const x = ANCHOR_PANEL_X - 18;
                const y = cy - ANCHOR_NODE_HEIGHT / 2;

                return (
                  <g
                    key={cNode.id}
                    onClick={() =>
                      handleSwitchTab(
                        activeTab === 'asset' ? 'exploration' : 'asset',
                        cNode.id,
                      )
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSwitchTab(
                          activeTab === 'asset' ? 'exploration' : 'asset',
                          cNode.id,
                        );
                      }
                    }}
                    aria-label={`Deschide ${cNode.data.label} în ${activeTab === 'asset' ? 'Exploration Graph' : 'Asset Graph'}`}
                    className="cursor-pointer outline-none"
                    opacity={isLinkedToSelected ? 1 : 0.62}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={ANCHOR_NODE_WIDTH}
                      height={ANCHOR_NODE_HEIGHT}
                      rx={7}
                      fill="#0b1120"
                      stroke={isLinkedToSelected ? cStyle.stroke : '#334155'}
                      strokeWidth={isLinkedToSelected ? 1.8 : 1.1}
                      strokeDasharray={isLinkedToSelected ? undefined : '3 2'}
                    />
                    <text
                      x={x + 12}
                      y={cy - 2}
                      fill="#f1f5f9"
                      fontSize="11"
                      fontFamily="JetBrains Mono, ui-monospace, monospace"
                      fontWeight={500}
                    >
                      {cNode.data.label}
                    </text>
                    <text
                      x={x + 12}
                      y={cy + 12}
                      fill={cNode.data.scope === 'in-scope' ? '#34d399' : '#f87171'}
                      fontSize="9.5"
                      fontFamily="Public Sans, system-ui, sans-serif"
                    >
                      {cNode.data.layer} · {cStyle.label}
                    </text>
                  </g>
                );
              })}
          </svg>
          </div>

          {/* Interactive HUD Minimap in bottom-left corner */}
          {showMinimap ? (
            <div
              aria-label="Minimap navigare graf"
              className="hidden sm:block absolute bottom-3 left-3 w-48 overflow-hidden rounded-md border border-slate-700/60 bg-slate-900/90 shadow-lg backdrop-blur-md"
            >
              <div className="flex items-center justify-between border-b border-slate-700/50 px-2.5 py-1 text-[10px]">
                <span className="inline-flex items-center gap-1 font-mono font-medium tracking-wider text-ink-secondary">
                  <MapIcon className="h-3 w-3 text-accent-ai-text" />
                  <span>MINIMAP</span>
                </span>
                <button
                  type="button"
                  onClick={handleToggleMinimap}
                  aria-label="Ascunde Minimap"
                  className="rounded p-0.5 text-ink-muted hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-ai"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="absolute inset-0 energy-grid pointer-events-none" />
      <div className="absolute inset-0 energy-grid" />
      <svg
                viewBox="0 0 885 385"
                className="h-[82px] w-full bg-canvas/80 p-1"
                role="img"
                aria-label="Miniatură interactivă a grafului"
              >
                {/* Viewport frame indicator */}
                <rect
                  x={12}
                  y={16}
                  width={861}
                  height={354}
                  rx={6}
                  fill="none"
                  stroke="#334155"
                  strokeWidth={2}
                  strokeDasharray="10 6"
                />
                {primaryEdges.map((edge) => {
                  const s = primaryById.get(edge.source);
                  const t = primaryById.get(edge.target);
                  if (!s || !t) return null;
                  return (
                    <line
                      key={`mm-e-${edge.id}`}
                      x1={s.position.x}
                      y1={s.position.y}
                      x2={t.position.x}
                      y2={t.position.y}
                      stroke="#475569"
                      strokeWidth={3}
                      opacity={0.7}
                    />
                  );
                })}
                {primaryNodes.map((node) => {
                  const active = node.id === selectedNode?.id;
                  const inScope = node.data.scope === 'in-scope';
                  return (
                    <rect
                      key={`mm-n-${node.id}`}
                      x={node.position.x - 42}
                      y={node.position.y - 16}
                      width={84}
                      height={32}
                      rx={5}
                      fill={inScope ? '#10b981' : '#ef4444'}
                      opacity={active ? 1 : inScope ? 0.65 : 0.45}
                      stroke={active ? '#f1f5f9' : 'none'}
                      strokeWidth={active ? 5 : 0}
                      onClick={() => handleSelectNode(node.id)}
                      className="cursor-pointer transition-opacity hover:opacity-100"
                    />
                  );
                })}
              </svg>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleToggleMinimap}
              aria-label="Afișează Minimap"
              className="hidden sm:inline-flex absolute bottom-3 left-3 items-center gap-1.5 rounded-md border border-slate-700/60 bg-slate-900/90 px-2.5 py-1.5 font-mono text-[10.5px] font-medium text-ink-secondary shadow-md backdrop-blur-md transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
            >
              <MapIcon className="h-3.5 w-3.5 text-accent-ai-text" />
              <span>MINIMAP</span>
            </button>
          )}
        </div>

        {/* Selected Node Inspector Footer */}
        {selectedNode && (
          <div className="grid grid-cols-1 gap-4 border-t border-border-subtle bg-surface px-5 py-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-ink-primary">
                  {selectedNode.data.label}
                </span>
                <span className="text-ink-muted" aria-hidden="true">
                  ·
                </span>
                <span className="text-ink-secondary">{selectedNode.data.layer}</span>
                <span className="text-ink-muted" aria-hidden="true">
                  ·
                </span>
                <span className={`font-medium ${getScopeStyle(selectedNode.data.scope).textClass}`}>
                  {getScopeStyle(selectedNode.data.scope).label}
                </span>
                <span className="text-ink-muted" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-ink-muted">id: {selectedNode.id}</span>
              </div>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {selectedNode.data.details}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {relatedAnchors.slice(0, 2).map((link) => {
                const targetId =
                  activeTab === 'asset' ? link.explorationNodeId : link.assetNodeId;
                const targetNode = counterpartById.get(targetId);
                if (!targetNode) return null;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() =>
                      handleSwitchTab(
                        activeTab === 'asset' ? 'exploration' : 'asset',
                        targetNode.id,
                      )
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface-elevated px-3 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-hover whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5 text-accent-ai-text" />
                    <span>
                      {link.relation}: <span className="font-mono">{targetNode.data.label}</span>
                    </span>
                  </button>
                );
              })}

              {selectedNode.data.linkedTaskId && (
                <button
                  type="button"
                  onClick={handleOpenLinkedTask}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-accent-ai/50 bg-accent-ai-soft/40 px-3 text-xs font-medium text-accent-ai-text transition-colors hover:bg-accent-ai-soft/70 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                >
                  <span>Deschide {selectedNode.data.linkedTaskId}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
});
