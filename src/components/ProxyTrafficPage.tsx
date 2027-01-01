import React, { useState, useEffect } from 'react';
import { Activity, Search, Filter, Download, Eye, Clock, ArrowUpRight, ArrowDownLeft, Shield, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface TrafficEntry {
  id: string;
  timestamp: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS' | 'PATCH';
  url: string;
  host: string;
  status: number;
  size: number;
  duration: number;
  contentType: string;
  direction: 'request' | 'response';
  tags: string[];
  hasEvidence: boolean;
}

const MOCK_TRAFFIC: TrafficEntry[] = [
  { id: 'TRX-001', timestamp: '02:16:12', method: 'GET', url: '/v2/orders?filter=status:open%27%20AND%20pg_sleep(4)--', host: 'api.corp.internal', status: 200, size: 4812, duration: 4812, contentType: 'application/json', direction: 'response', tags: ['SQLi probe', 'timing'], hasEvidence: true },
  { id: 'TRX-002', timestamp: '02:16:04', method: 'GET', url: '/v2/orders?filter=status:open%27%20AND%201=1--', host: 'api.corp.internal', status: 200, size: 118, duration: 118, contentType: 'application/json', direction: 'response', tags: ['SQLi probe', 'boolean'], hasEvidence: true },
  { id: 'TRX-003', timestamp: '02:14:52', method: 'GET', url: '/v2/orders?filter=status:open&limit=2', host: 'api.corp.internal', status: 200, size: 112, duration: 112, contentType: 'application/json', direction: 'response', tags: ['baseline'], hasEvidence: false },
  { id: 'TRX-004', timestamp: '02:14:15', method: 'OPTIONS', url: '/v2/orders', host: 'api.corp.internal', status: 204, size: 48, duration: 48, contentType: 'text/html', direction: 'response', tags: ['schema discovery'], hasEvidence: false },
  { id: 'TRX-005', timestamp: '02:13:58', method: 'POST', url: '/oauth/token', host: 'auth.corp.internal', status: 200, size: 512, duration: 245, contentType: 'application/json', direction: 'response', tags: ['auth', 'OAuth2'], hasEvidence: false },
  { id: 'TRX-006', timestamp: '02:13:40', method: 'GET', url: '/v2/search?q=admin', host: 'api.corp.internal', status: 200, size: 1024, duration: 156, contentType: 'application/json', direction: 'response', tags: ['fuzzing'], hasEvidence: false },
  { id: 'TRX-007', timestamp: '02:13:12', method: 'GET', url: '/admin/users/export-roles', host: 'admin.corp.internal', status: 403, size: 89, duration: 32, contentType: 'application/json', direction: 'response', tags: ['blocked', 'privileged'], hasEvidence: false },
  { id: 'TRX-008', timestamp: '02:12:55', method: 'GET', url: '/legacy/export', host: 'assets-legacy.ext', status: 0, size: 0, duration: 0, contentType: '-', direction: 'request', tags: ['out-of-scope', 'blocked by guard'], hasEvidence: false },
];

type MethodFilter = 'ALL' | 'GET' | 'POST' | 'PUT' | 'DELETE' | 'OPTIONS';
type StatusFilter = 'ALL' | '2xx' | '3xx' | '4xx' | '5xx' | '0';

export function ProxyTrafficPage() {
  const [traffic, setTraffic] = useState<TrafficEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<MethodFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [selectedEntry, setSelectedEntry] = useState<TrafficEntry | null>(null);


  // Fetch traffic real din backend
  useEffect(() => {
    fetch('/api/proxy')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setTraffic(data);
        } else {
          setTraffic(MOCK_TRAFFIC);
        }
      })
      .catch(() => setTraffic(MOCK_TRAFFIC));
  }, []);

  const filtered = traffic.filter((t) => {
    const matchesSearch = t.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.host.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesMethod = methodFilter === 'ALL' || t.method === methodFilter;
    const matchesStatus = statusFilter === 'ALL' ||
      (statusFilter === '2xx' && t.status >= 200 && t.status < 300) ||
      (statusFilter === '3xx' && t.status >= 300 && t.status < 400) ||
      (statusFilter === '4xx' && t.status >= 400 && t.status < 500) ||
      (statusFilter === '5xx' && t.status >= 500) ||
      (statusFilter === '0' && t.status === 0);
    return matchesSearch && matchesMethod && matchesStatus;
  });

  const stats = {
    total: traffic.length,
    captured: traffic.filter(t => t.status > 0).length,
    blocked: traffic.filter(t => t.status === 0 || t.status === 403).length,
    evidence: traffic.filter(t => t.hasEvidence).length,
  };

  const getStatusColor = (status: number) => {
    if (status === 0) return 'text-slate-500';
    if (status < 300) return 'text-emerald-400';
    if (status < 400) return 'text-blue-400';
    if (status < 500) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      GET: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      POST: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      PUT: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
      DELETE: 'bg-red-500/20 text-red-300 border-red-500/30',
      OPTIONS: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
      PATCH: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    };
    return colors[method] || colors.GET;
  };

  return (
    <div className="text-slate-200 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight flex items-center gap-3">
          <Activity className="w-8 h-8 text-emerald-400" />
          Proxy Traffic
        </h1>
        <p className="text-slate-400 max-w-3xl">
          Inspector HTTP/HTTPS conectat la Recording Proxy pentru audit complet al cererilor.
          <span className="text-emerald-400 font-mono ml-2">● 127.0.0.1:8088</span>
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Total Captured</p>
          <p className="text-3xl font-bold text-white font-mono">{stats.total}</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-emerald-500/30 rounded-xl p-5 shadow-lg shadow-emerald-500/10">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Successful</p>
          <p className="text-3xl font-bold text-emerald-400 font-mono">{stats.captured}</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-red-500/30 rounded-xl p-5 shadow-lg shadow-red-500/10">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Blocked / OOS</p>
          <p className="text-3xl font-bold text-red-400 font-mono">{stats.blocked}</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-yellow-500/30 rounded-xl p-5 shadow-lg shadow-yellow-500/10">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">With Evidence</p>
          <p className="text-3xl font-bold text-yellow-400 font-mono">{stats.evidence}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Caută URL, host sau tag..."
            className="w-full bg-slate-900/60 border border-slate-700/50 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 font-mono"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['ALL', 'GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] as MethodFilter[]).map((m) => (
            <button
              key={m}
              onClick={() => setMethodFilter(m)}
              className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-all border ${
                methodFilter === m
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                  : 'bg-slate-900/40 text-slate-400 border-slate-700/50 hover:text-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['ALL', '2xx', '3xx', '4xx', '5xx', '0'] as StatusFilter[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-all border ${
                statusFilter === s
                  ? 'bg-blue-500/20 text-blue-300 border-blue-500/50'
                  : 'bg-slate-900/40 text-slate-400 border-slate-700/50 hover:text-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded text-xs font-medium transition-all ml-auto">
          <Download className="w-3 h-3" /> Export HAR
        </button>
      </div>

      {/* Traffic Table */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-950/50 border-b border-slate-800">
              <tr className="text-xs text-slate-400 uppercase tracking-wider">
                <th className="text-left px-4 py-3 font-mono text-xs uppercase tracking-wider text-slate-400">Time</th>
                <th className="text-left px-4 py-3 font-mono text-xs uppercase tracking-wider text-slate-400">Method</th>
                <th className="text-left px-4 py-3 font-medium">Host + URL</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Size</th>
                <th className="text-right px-4 py-3 font-medium">Duration</th>
                <th className="text-left px-4 py-3 font-medium">Tags</th>
                <th className="text-center px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr
                  key={entry.id}
                  onClick={() => setSelectedEntry(entry)}
                  className={`border-b border-slate-800/50 cursor-pointer transition-all hover:bg-emerald-500/5 hover:border-l-2 hover:border-emerald-500/50 hover:bg-emerald-500/5 hover:border-l-2 hover:border-emerald-500/50 hover:bg-emerald-500/5 hover:border-l-2 hover:border-emerald-500/50 hover:bg-slate-800/30 ${
                    selectedEntry?.id === entry.id ? 'bg-emerald-500/5' : ''
                  }`}
                >
                  <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      {entry.timestamp}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 text-xs font-mono font-bold rounded border ${getMethodColor(entry.method)}`}>
                      {entry.method}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {entry.direction === 'request' ? (
                        <ArrowUpRight className="w-3 h-3 text-blue-400" />
                      ) : (
                        <ArrowDownLeft className="w-3 h-3 text-emerald-400" />
                      )}
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-slate-200 truncate max-w-xs">{entry.url}</p>
                        <p className="text-xs text-slate-500 truncate">{entry.host}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-mono text-xs font-bold ${getStatusColor(entry.status)}`}>
                      {entry.status === 0 ? '—' : entry.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-300">
                    {entry.size > 0 ? `${entry.size}B` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-300">
                    {entry.duration > 0 ? `${entry.duration}ms` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`px-1.5 py-0.5 text-[10px] rounded border font-medium ${
                            tag.includes('blocked') || tag.includes('out-of-scope')
                              ? 'bg-red-500/10 text-red-300 border-red-500/30'
                              : tag.includes('SQLi') || tag.includes('probe')
                              ? 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30'
                              : 'bg-slate-800/50 text-slate-400 border-slate-700/50'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {entry.hasEvidence && (
                        <span title="Has bound evidence" className="text-yellow-400">
                          <Shield className="w-4 h-4" />
                        </span>
                      )}
                      <button className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <Activity className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">Niciun trafic nu corespunde filtrelor selectate.</p>
          </div>
        )}
      </div>

      {/* Inspector Drawer */}
      {selectedEntry && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/40 backdrop-blur-sm" onClick={() => setSelectedEntry(null)}>
          <div
            className="w-full max-w-2xl h-[80vh] bg-slate-900 border-l border-slate-700 shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-slate-900/95 backdrop-blur border-b border-slate-800 p-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-xs font-mono font-bold rounded border ${getMethodColor(selectedEntry.method)}`}>
                    {selectedEntry.method}
                  </span>
                  <span className="font-mono text-sm">{selectedEntry.url}</span>
                </h3>
                <p className="text-xs text-slate-400 font-mono">{selectedEntry.host} · {selectedEntry.timestamp}</p>
              </div>
              <button onClick={() => setSelectedEntry(null)} className="p-2 rounded hover:bg-slate-800 text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Meta */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-950/50 rounded-lg p-3 border border-slate-800">
                  <p className="text-slate-500 mb-1">Status</p>
                  <p className={`font-mono font-bold ${getStatusColor(selectedEntry.status)}`}>
                    {selectedEntry.status === 0 ? 'BLOCKED' : selectedEntry.status}
                  </p>
                </div>
                <div className="bg-slate-950/50 rounded-lg p-3 border border-slate-800">
                  <p className="text-slate-500 mb-1">Duration</p>
                  <p className="font-mono font-bold text-white">{selectedEntry.duration}ms</p>
                </div>
                <div className="bg-slate-950/50 rounded-lg p-3 border border-slate-800">
                  <p className="text-slate-500 mb-1">Content-Type</p>
                  <p className="font-mono text-slate-200">{selectedEntry.contentType}</p>
                </div>
                <div className="bg-slate-950/50 rounded-lg p-3 border border-slate-800">
                  <p className="text-slate-500 mb-1">Evidence</p>
                  <p className="font-mono text-slate-200 flex items-center gap-1.5">
                    {selectedEntry.hasEvidence ? (
                      <><CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Bound</>
                    ) : (
                      <><AlertTriangle className="w-3.5 h-3.5 text-yellow-400" /> Not bound</>
                    )}
                  </p>
                </div>
              </div>

              {/* Tags */}
              <div>
                <p className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedEntry.tags.map((tag) => (
                    <span key={tag} className="px-2 py-1 text-xs bg-slate-800 text-slate-300 rounded border border-slate-700">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Mock Request/Response */}
              <div>
                <p className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Request (mock)</p>
                <pre className="bg-slate-950 rounded-lg p-3 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto">
{`${selectedEntry.method} ${selectedEntry.url} HTTP/1.1
Host: ${selectedEntry.host}
X-SSociety-Session: sandbox-042
User-Agent: SSociety-Worker/sandbox`}
                </pre>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Response (mock)</p>
                <pre className="bg-slate-950 rounded-lg p-3 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto">
{`HTTP/1.1 ${selectedEntry.status} ${selectedEntry.status === 0 ? 'BLOCKED' : 'OK'}
Content-Type: ${selectedEntry.contentType}
X-Recording-Proxy: SSociety/1.0
Content-Length: ${selectedEntry.size}

[body truncated — mock data]`}
                </pre>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-800">
                <button className="flex-1 px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 rounded-lg text-sm font-medium transition-all">
                  Bind to Finding
                </button>
                <button className="flex-1 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-300 rounded-lg text-sm font-medium transition-all">
                  Replay Request
                </button>
                <button className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-all">
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
