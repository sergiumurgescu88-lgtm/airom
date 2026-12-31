import React, { useState, useEffect } from 'react';
import { Crosshair, Play, Pause, CheckCircle, Clock, Target, FileWarning, Plus, Search, ChevronDown, ChevronUp, TrendingUp, AlertTriangle } from 'lucide-react';

interface Engagement {
  id: string;
  name: string;
  company: string;
  status: 'active' | 'paused' | 'completed';
  targets: number;
  findings: number;
  criticalFindings: number;
  progress: number;
  startedAt: string;
  lastActivity: string;
  llmBudgetUsed: number;
  llmBudgetLimit: number;
  description: string;
}

const MOCK_ENGAGEMENTS: Engagement[] = [
  {
    id: 'ENG-001',
    name: 'Q4 Pentest — FinCore Payments',
    company: 'FinCore Payments',
    status: 'active',
    targets: 40,
    findings: 7,
    criticalFindings: 2,
    progress: 78.4,
    startedAt: '2026-12-29 02:00',
    lastActivity: '2026-12-30 12:50',
    llmBudgetUsed: 43,
    llmBudgetLimit: 100,
    description: 'Testare autonomă completă a infrastructurii API FinCore. Scope: api.corp.internal, auth.corp.internal.',
  },
  {
    id: 'ENG-002',
    name: 'Red Team — Legacy Partner',
    company: 'Legacy Partner Ext',
    status: 'paused',
    targets: 12,
    findings: 3,
    criticalFindings: 1,
    progress: 45.0,
    startedAt: '2026-12-27 14:30',
    lastActivity: '2026-12-28 09:15',
    llmBudgetUsed: 28,
    llmBudgetLimit: 50,
    description: 'Evaluare security posture pentru partenerul extern. Pauzat în așteptarea aprobării scope extins.',
  },
  {
    id: 'ENG-003',
    name: 'Compliance Scan — Internal HR',
    company: 'SSociety Internal',
    status: 'completed',
    targets: 8,
    findings: 2,
    criticalFindings: 0,
    progress: 100,
    startedAt: '2026-12-20 08:00',
    lastActivity: '2026-12-22 16:45',
    llmBudgetUsed: 12,
    llmBudgetLimit: 30,
    description: 'Scanare de conformitate pentru portalul HR intern. Finalizat cu 2 findings medium remediate.',
  },
];

type FilterStatus = 'all' | 'active' | 'paused' | 'completed';

export function EngagementsPage() {
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);


  // Fetch engagements reale din backend
  useEffect(() => {
    fetch('/api/engagements')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setEngagements(data);
        } else {
          setEngagements(MOCK_ENGAGEMENTS);
        }
      })
      .catch(() => setEngagements(MOCK_ENGAGEMENTS));
  }, []);

  const filtered = engagements.filter((e) => {
    const matchesFilter = filter === 'all' || e.status === filter;
    const matchesSearch =
      e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.company.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: engagements.length,
    active: engagements.filter((e) => e.status === 'active').length,
    totalFindings: engagements.reduce((sum, e) => sum + e.findings, 0),
    totalCritical: engagements.reduce((sum, e) => sum + e.criticalFindings, 0),
  };

  const getStatusBadge = (status: Engagement['status']) => {
    const styles = {
      active: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      paused: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
      completed: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    };
    const labels = { active: 'Active', paused: 'Paused', completed: 'Completed' };
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded border ${styles[status]}`}>
        {status === 'active' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
        {status === 'paused' && <Pause className="w-3 h-3" />}
        {status === 'completed' && <CheckCircle className="w-3 h-3" />}
        {labels[status]}
      </span>
    );
  };

  const getProgressColor = (progress: number) => {
    if (progress >= 75) return 'bg-emerald-500';
    if (progress >= 40) return 'bg-yellow-500';
    return 'bg-blue-500';
  };

  return (
    <div className="text-slate-200 p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 tracking-tight flex items-center gap-3">
            <Crosshair className="w-8 h-8 text-emerald-400" />
            Engagements
          </h1>
          <p className="text-slate-400 max-w-2xl">
            Workspace pentru gestionarea sesiunilor de testare autonomă, ținte și calendare de execuție.
          </p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 rounded-lg text-sm font-medium transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/20"
        >
          <Plus className="w-4 h-4" />
          New Engagement
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Total Engagements</p>
          <p className="text-3xl font-bold text-white">{stats.total}</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-emerald-500/30 rounded-xl p-5 shadow-lg shadow-emerald-500/10">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Active Now</p>
          <p className="text-3xl font-bold text-emerald-400">{stats.active}</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-red-500/30 rounded-xl p-5 shadow-lg shadow-red-500/10">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Total Findings</p>
          <p className="text-3xl font-bold text-red-400">{stats.totalFindings}</p>
          <p className="text-xs text-slate-500 mt-1">{stats.totalCritical} critical</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-blue-500/30 rounded-xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Avg Progress</p>
          <p className="text-3xl font-bold text-blue-400">
            {Math.round(MOCK_ENGAGEMENTS.reduce((s, e) => s + e.progress, 0) / engagements.length)}%
          </p>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Caută după nume sau companie..."
            className="w-full bg-slate-900/60 border border-slate-700/50 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'active', 'paused', 'completed'] as FilterStatus[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium uppercase tracking-wider transition-all duration-300 border ${
                filter === f
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                  : 'bg-slate-900/40 text-slate-400 border-slate-700/50 hover:text-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Engagements List */}
      <div className="space-y-3">
        {filtered.map((engagement) => {
          const isExpanded = expandedId === engagement.id;
          return (
            <div
              key={engagement.id}
              className="group bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-5 transition-all duration-300 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/5"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className="font-mono text-xs text-slate-500">{engagement.id}</span>
                    {getStatusBadge(engagement.status)}
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-1">{engagement.name}</h3>
                  <p className="text-sm text-slate-400">{engagement.company}</p>
                </div>
                <button
                  onClick={() => setExpandedId(isExpanded ? null : engagement.id)}
                  className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                >
                  {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>
              </div>

              {/* Progress Bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Progress</span>
                  <span className="font-mono text-white">{engagement.progress}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${getProgressColor(engagement.progress)}`}
                    style={{ width: `${engagement.progress}%` }}
                  />
                </div>
              </div>

              {/* Metrics Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <Target className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-400">Targets:</span>
                  <span className="font-mono text-white">{engagement.targets}</span>
                </div>
                <div className="flex items-center gap-2">
                  <FileWarning className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-400">Findings:</span>
                  <span className="font-mono text-white">{engagement.findings}</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  <span className="text-slate-400">Critical:</span>
                  <span className="font-mono text-red-400">{engagement.criticalFindings}</span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-slate-400">Budget:</span>
                  <span className="font-mono text-white">${engagement.llmBudgetUsed}/${engagement.llmBudgetLimit}</span>
                </div>
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-300">
                  <p className="text-sm text-slate-300 mb-3">{engagement.description}</p>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-slate-500 mb-1">Started</p>
                      <p className="font-mono text-slate-200">{engagement.startedAt}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 mb-1">Last Activity</p>
                      <p className="font-mono text-slate-200">{engagement.lastActivity}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 rounded text-xs font-medium transition-all">
                      <Play className="w-3 h-3" /> Resume
                    </button>
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-500/50 text-yellow-300 rounded text-xs font-medium transition-all">
                      <Pause className="w-3 h-3" /> Pause
                    </button>
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded text-xs font-medium transition-all">
                      <Clock className="w-3 h-3" /> View Logs
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-12 bg-slate-900/30 rounded-xl border border-slate-800 border-dashed">
            <Crosshair className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">Niciun engagement găsit pentru filtrele selectate.</p>
          </div>
        )}
      </div>

      {/* New Engagement Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-400" />
              New Engagement
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Name</label>
                <input
                  type="text"
                  placeholder="ex: Q1 Pentest — Acme Corp"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Company</label>
                <input
                  type="text"
                  placeholder="ex: Acme Corp"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">LLM Budget Limit (USD)</label>
                <input
                  type="number"
                  defaultValue={100}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowNewModal(false)}
                className="flex-1 px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 rounded-lg text-sm font-medium transition-all"
              >
                Create (Mock)
              </button>
              <button
                onClick={() => setShowNewModal(false)}
                className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-all"
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-3 text-center">
              ⚠️ Mock functionality — nu creează engagement real fără backend conectat.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
