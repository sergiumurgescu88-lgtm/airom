import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Maximize2, Network, RotateCcw, X } from 'lucide-react';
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

// Demo nodes (fallback dacă API-ul nu returnează date)
const DEMO_NODES: GraphNode[] = [
  { id: 'orders', label: '/v2/orders', status: 'critical', x: 520, y: 200, r: 22, endpoints: 8, kind: 'Endpoint', note: 'Suspectat de injecție SQL boolean/timing pe parametrul filter.' },
  { id: 'search', label: '/v2/search', status: 'in-scope', x: 380, y: 280, r: 18, endpoints: 4, kind: 'Endpoint', note: 'Endpoint de căutare, monitorizat.' },
  { id: 'api', label: 'api.corp.internal', status: 'in-scope', x: 300, y: 180, r: 24, endpoints: 12, kind: 'Host', note: 'API principal - testare completă.' },
  { id: 'auth', label: 'auth.corp.internal', status: 'in-scope', x: 220, y: 280, r: 20, endpoints: 3, kind: 'Host', note: 'Serviciu OAuth2.' },
  { id: 'admin', label: 'admin.corp.internal', status: 'pending', x: 180, y: 180, r: 18, endpoints: 6, kind: 'Host', note: 'Consolă administrativă - necesită aprobare.' },
  { id: 'legacy', label: 'assets-legacy.ext', status: 'out-of-scope', x: 120, y: 300, r: 16, endpoints: 2, kind: 'Host', note: 'Domeniu extern - blocare automată.' },
  { id: 'invoices', label: 's3-invoices', status: 'in-scope', x: 420, y: 100, r: 16, endpoints: 1, kind: 'Storage', note: 'Bucket S3 pentru facturi.' },
  { id: 'billing', label: 'billing-worker', status: 'ai-active', x: 480, y: 320, r: 18, endpoints: 5, kind: 'Worker', note: 'Worker AI pentru procesare facturi.' },
];

const DEMO_EDGES = [
  { from: 'api', to: 'orders', dashed: false },
  { from: 'api', to: 'search', dashed: false },
  { from: 'api', to: 'auth', dashed: false },
  { from: 'auth', to: 'admin', dashed: true },
  { from: 'api', to: 'legacy', dashed: true },
  { from: 'api', to: 'invoices', dashed: false },
  { from: 'orders', to: 'billing', dashed: true },
];

interface SimNode extends GraphNode {
  vx: number;
  vy: number;
  fx: number | null;
  fy: number | null;
}

export function CoverageGraph() {
  const [filter, setFilter] = useState<GraphFilter>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [edges, setEdges] = useState<typeof DEMO_EDGES>([]);
  const [isDragging, setIsDragging] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number } | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const animRef = useRef<number>(0);
  const nodesRef = useRef<SimNode[]>([]);

  // Fetch date reale din API
  useEffect(() => {
    let cancelled = false;
    fetch('/api/graphs')
      .then(r => r.json())
      .then(data => {
        if (cancelled) return;
        if (data?.assetNodes && data.assetNodes.length > 0) {
          // Transformăm datele din API în format GraphNode
          const apiNodes: GraphNode[] = data.assetNodes.map((n: any) => ({
            id: n.id,
            label: n.label,
            status: n.scope === 'in-scope' ? 'in-scope' : n.scope === 'critical' ? 'critical' : 'out-of-scope',
            x: n.x || 300,
            y: n.y || 200,
            r: n.r || 18,
            endpoints: n.endpoints || 0,
            kind: n.kind || 'Node',
            note: n.note || '',
          }));
          const apiEdges = (data.anchorLinks || []).map((l: any) => ({
            from: l.from,
            to: l.to,
            dashed: l.dashed || false,
          }));
          // Adăugăm și edges între domenii și porturi
          data.assetNodes.forEach((domainNode: any) => {
            data.assetNodes.forEach((portNode: any) => {
              if (portNode.id.startsWith('port-') && portNode.id.includes(`-${domainNode.id.split('-')[1]}-`)) {
                apiEdges.push({ from: domainNode.id, to: portNode.id, dashed: false });
              }
            });
          });
          setNodes(apiNodes.map(n => ({ ...n, vx: 0, vy: 0, fx: null, fy: null })));
          setEdges(apiEdges);
        } else {
          setNodes(DEMO_NODES.map(n => ({ ...n, vx: 0, vy: 0, fx: null, fy: null })));
          setEdges(DEMO_EDGES);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNodes(DEMO_NODES.map(n => ({ ...n, vx: 0, vy: 0, fx: null, fy: null })));
          setEdges(DEMO_EDGES);
        }
      });
    return () => { cancelled = true; };
  }, []);

  // Force-directed simulation
  useEffect(() => {
    nodesRef.current = nodes;
    const simulate = () => {
      const currentNodes = nodesRef.current;
      if (currentNodes.length === 0) return;
      
      const width = 800;
      const height = 450;
      const alpha = 0.3;
      
      // Repulsie între toate nodurile
      for (let i = 0; i < currentNodes.length; i++) {
        for (let j = i + 1; j < currentNodes.length; j++) {
          const a = currentNodes[i];
          const b = currentNodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = 800 / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          if (a.fx === null) { a.vx -= fx * alpha; a.vy -= fy * alpha; }
          if (b.fx === null) { b.vx += fx * alpha; b.vy += fy * alpha; }
        }
      }
      
      // Atractive pe muchii
      edges.forEach(edge => {
        const a = currentNodes.find(n => n.id === edge.from);
        const b = currentNodes.find(n => n.id === edge.to);
        if (!a || !b) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (dist - 120) * 0.01;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        if (a.fx === null) { a.vx += fx * alpha; a.vy += fy * alpha; }
        if (b.fx === null) { b.vx -= fx * alpha; b.vy -= fy * alpha; }
      });
      
      // Gravitație spre centru
      currentNodes.forEach(n => {
        if (n.fx !== null) return;
        n.vx += (width / 2 - n.x) * 0.001 * alpha;
        n.vy += (height / 2 - n.y) * 0.001 * alpha;
        n.vx *= 0.85;
        n.vy *= 0.85;
        n.x += n.vx;
        n.y += n.vy;
        // Limite
        n.x = Math.max(n.r, Math.min(width - n.r, n.x));
        n.y = Math.max(n.r, Math.min(height - n.r, n.y));
      });
      
      setNodes([...currentNodes]);
      animRef.current = requestAnimationFrame(simulate);
    };
    
    animRef.current = requestAnimationFrame(simulate);
    return () => cancelAnimationFrame(animRef.current);
  }, [edges]);

  const nodesById = useMemo(() => {
    const map = new Map<string, GraphNode>();
    nodes.forEach(n => map.set(n.id, n));
    return map;
  }, [nodes]);

  const selectedNode = useMemo(
    () => nodes.find(n => n.id === selectedNodeId),
    [nodes, selectedNodeId]
  );

  const isNodeVisible = useCallback((node: GraphNode) => 
    filter === 'all' || node.status === filter,
    [filter]
  );

  const handleMouseDown = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    setIsDragging(nodeId);
    setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, fx: n.x, fy: n.y } : n));
  }, []);

  const handleSvgMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === svgRef.current || (e.target as Element).tagName === 'rect') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const x = (e.clientX - rect.left - pan.x) / zoom;
      const y = (e.clientY - rect.top - pan.y) / zoom;
      setNodes(prev => prev.map(n => 
        n.id === isDragging ? { ...n, x, y, fx: x, fy: y, vx: 0, vy: 0 } : n
      ));
    } else if (isPanning && panStart) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
  }, [isDragging, isPanning, panStart, zoom, pan]);

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setNodes(prev => prev.map(n => 
        n.id === isDragging ? { ...n, fx: null, fy: null } : n
      ));
      setIsDragging(null);
    }
    setIsPanning(false);
    setPanStart(null);
  }, [isDragging]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(z => Math.max(0.3, Math.min(3, z * delta)));
  }, []);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  return (
    <section
      aria-labelledby="coverage-graph-heading"
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-700/40 bg-gradient-to-br from-slate-900/95 to-slate-950/95 backdrop-blur-xl shadow-xl shadow-slate-950/60 holographic-border"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-700/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 shrink-0 text-accent-ai-text" />
            <h2 id="coverage-graph-heading" className="font-display text-sm font-semibold text-ink-primary truncate">
              Force-Directed Coverage Graph
            </h2>
          </div>
          <p className="text-xs text-ink-muted">
            {nodes.length} noduri · {edges.length} conexiuni · Trage nodurile · Scroll pentru zoom
          </p>
        </div>
        <div className="flex items-center gap-2">
          {FILTER_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={[
                'rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                filter === tab.id
                  ? 'bg-accent-ai/20 text-accent-ai-text ring-1 ring-accent-ai/50'
                  : 'text-ink-muted hover:text-ink-primary',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Graph area */}
      <div className="relative flex-1 overflow-hidden bg-slate-950/50">
        <div className="absolute inset-0 energy-grid pointer-events-none" />
      <svg
          ref={svgRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid meet"
          onMouseDown={handleSvgMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Grid */}
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.5" opacity="0.3" />
            </pattern>
            <rect width="800" height="450" fill="url(#grid)" />

            {/* Edges */}
            {edges.map((edge, idx) => {
              const source = nodesById.get(edge.from);
              const target = nodesById.get(edge.to);
              if (!source || !target) return null;
              if (!isNodeVisible(source) || !isNodeVisible(target)) return null;
              const isSelected = selectedNodeId === edge.from || selectedNodeId === edge.to;
              return (
                <line
                  key={`edge-${idx}`}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={isSelected ? '#3b82f6' : '#475569'}
                  strokeWidth={isSelected ? 2 : 1}
                  strokeDasharray={edge.dashed ? '4 4' : undefined}
                  opacity={isSelected ? 1 : 0.6}
                />
              );
            })}

            {/* Nodes */}
            {nodes.map(node => {
              if (!isNodeVisible(node)) return null;
              const meta = STATUS_META[node?.status || 'in-scope'] || STATUS_META['in-scope'];
              const isSelected = selectedNodeId === node.id;
              const isHovered = hoveredNode === node.id;
              const isConnected = selectedNodeId && edges.some(e => 
                (e.from === selectedNodeId && e.to === node.id) || 
                (e.to === selectedNodeId && e.from === node.id)
              );
              const dimmed = selectedNodeId && !isSelected && !isConnected;
              
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer"
                  onMouseDown={(e) => handleMouseDown(e, node.id)}
                  onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  opacity={dimmed ? 0.3 : 1}
                >
                  {/* Glow effect for critical */}
                  {node.status === 'critical' && (
                    <circle r={node.r + 8} fill={meta.stroke} opacity="0.2">
                      <animate attributeName="r" values={`${node.r + 6};${node.r + 12};${node.r + 6}`} dur="2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.3;0.1;0.3" dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}
                  {/* Selection ring */}
                  {isSelected && <circle r={node.r + 4} fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray="3 3" />}
                  {/* Main circle */}
                  <circle r={node.r} fill={meta.fill} stroke={meta.stroke} strokeWidth={isSelected ? 3 : 2} />
                  {/* Label */}
                  <text
                    y={node.r + 14}
                    textAnchor="middle"
                    className="fill-slate-300 text-[10px] font-mono pointer-events-none"
                  >
                    {node.label}
                  </text>
                  {/* Tooltip on hover */}
                  {isHovered && (
                    <g transform={`translate(0, ${-node.r - 30})`}>
                      <rect x="-80" y="-20" width="160" height="35" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="1" />
                      <text x="0" y="-5" textAnchor="middle" className="fill-white text-[10px] font-semibold">{node.label}</text>
                      <text x="0" y="8" textAnchor="middle" className="fill-slate-400 text-[9px]">{node.kind} · {node.endpoints} endpoints</text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Zoom controls */}
        <div className="absolute bottom-3 right-3 flex flex-col gap-1">
          <button
            onClick={() => setZoom(z => Math.min(3, z * 1.2))}
            className="inline-flex h-7 w-7 items-center justify-center rounded bg-slate-800/80 text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
          >
            +
          </button>
          <button
            onClick={() => setZoom(z => Math.max(0.3, z * 0.8))}
            className="inline-flex h-7 w-7 items-center justify-center rounded bg-slate-800/80 text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
          >
            −
          </button>
          <button
            onClick={resetView}
            className="inline-flex h-7 w-7 items-center justify-center rounded bg-slate-800/80 text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
            title="Reset view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Selected node details panel */}
        {selectedNode && (
          <div className="absolute top-3 right-3 w-64 rounded-lg border border-slate-700/50 bg-slate-900/95 backdrop-blur-md p-3">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-xs font-semibold text-white font-mono">{selectedNode.label}</p>
                <p className="text-[10px] text-slate-400">{selectedNode.kind} · {selectedNode.endpoints} endpoints</p>
              </div>
              <button
                onClick={() => setSelectedNodeId(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5 mb-2">
              <span className={`inline-block h-2 w-2 rounded-full ${STATUS_META[selectedNode.status]?.swatchClass || 'bg-slate-500'}`} />
              <span className={`text-[10px] font-medium ${STATUS_META[selectedNode.status]?.textClass || 'text-slate-400'}`}>
                {STATUS_META[selectedNode.status]?.label || selectedNode.status}
              </span>
            </div>
            {selectedNode.note && (
              <p className="text-[10px] text-slate-300 leading-relaxed">{selectedNode.note}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
