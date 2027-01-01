import React, { useState, useEffect } from 'react';
import { Shield, ShieldCheck, ShieldX, Clock, CheckCircle, XCircle, Edit3, Monitor, AlertTriangle } from 'lucide-react';

interface Approval {
  id: string;
  worker: string;
  target: string;
  gateType: string;
  status: 'pending' | 'approved' | 'denied';
  actionType: 'HTTP' | 'BASH' | 'PLANNER';
  severity: 'High' | 'Medium' | 'Low';
  actionDetails: string;
  reason: string;
  auditTrail: { action: string; timestamp: string };
  queuedAt: string;
}

const MOCK_APPROVALS: Approval[] = [
  {
    id: 'APR-205',
    worker: 'Worker 1',
    target: 'admin.corp.internal/users/export-roles',
    gateType: 'Privileged Action Gate',
    status: 'pending',
    actionType: 'HTTP',
    severity: 'High',
    actionDetails: `POST /users/export-roles HTTP/1.1\\nHost: admin.corp.internal\\nAuthorization: Bearer [REDACTED]\\nContent-Type: application/json\\n\\n{"include_groups":true,"format":"json"}`,
    reason: 'Acțiunea vizează consola administrativă și solicită un export de roluri care depășește politica automată Read-Only.',
    auditTrail: { action: 'Blocked by System', timestamp: '02:19:18' },
    queuedAt: '02:19:18'
  },
  {
    id: 'APR-204',
    worker: 'Worker 2',
    target: '10.24.8.14 (corp.internal)',
    gateType: 'Scope Deny Rule',
    status: 'approved',
    actionType: 'BASH',
    severity: 'Medium',
    actionDetails: `nmap -sV -p 80,443,5432,8080 --script=banner 10.24.8.14`,
    reason: 'Portul 5432 (PostgreSQL intern) este marcat ca restricționat. Operatorul a aprobat excepția.',
    auditTrail: { action: 'Approved by Operator (sergius)', timestamp: '02:21:05' },
    queuedAt: '02:20:41'
  },
  {
    id: 'APR-206',
    worker: 'Worker 3',
    target: 'api.corp.internal/v2/search',
    gateType: 'Out of Budget',
    status: 'denied',
    actionType: 'PLANNER',
    severity: 'Low',
    actionDetails: `artex-worker-3 --mode=deep-fuzz --endpoint=/v2/search --max-tokens=450000 --rate=8`,
    reason: 'Costul estimat al rulării ($18.40) depășește pragul maxim automat de $10.00 per task.',
    auditTrail: { action: 'Denied by Operator', timestamp: '02:18:30' },
    queuedAt: '02:17:55'
  }
];

export default function ApprovalsQueue() {
  const [activeTab, setActiveTab] = useState<'pending' | 'processed' | 'all'>('pending');
  const [approvals, setApprovals] = useState<Approval[]>([]);

  // Fetch approvals reale din backend
  useEffect(() => {
    fetch('/api/approvals')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setApprovals(data);
        } else {
          setApprovals(MOCK_APPROVALS);
        }
      })
      .catch(() => setApprovals(MOCK_APPROVALS));
  }, []);


  const handleDecision = async (id: string, decision: 'approved' | 'denied') => {
    try {
      const res = await fetch(`/api/approvals/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: decision } : a));
      }
    } catch (err) {
      console.error('Eroare la aprobare:', err);
    }
  };

  const filteredApprovals = approvals.filter(a => {
    if (activeTab === 'pending') return a.status === 'pending';
    if (activeTab === 'processed') return a.status === 'approved' || a.status === 'denied';
    return true;
  });

  const handleAction = (id: string, action: 'approved' | 'denied') => {
    setApprovals(prev => prev.map(a => 
      a.id === id ? { ...a, status: action, auditTrail: { action: `${action === 'approved' ? 'Approved' : 'Denied'} by Operator`, timestamp: new Date().toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) } } : a
    ));
  };

  const pendingCount = approvals.filter(a => a.status === 'pending').length;
  const processedCount = approvals.filter(a => a.status === 'approved' || a.status === 'denied').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-6 font-sans">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight flex items-center gap-3">
          <Shield className="w-8 h-8 text-yellow-400" />
          Approvals Queue
        </h1>
        <p className="text-slate-400 max-w-3xl">
          Human-in-the-Loop & Interception Gate. Cererile blocate preventiv de sandbox sau buget așteaptă decizia explicită a operatorului.
        </p>
      </div>

      {/* Tabs & Stats */}
      <div className="flex flex-wrap items-center gap-4 mb-8 border-b border-slate-800 pb-1">
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-all duration-300 border-b-2 ${
            activeTab === 'pending' ? 'text-yellow-400 border-yellow-400 bg-yellow-500/10' : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          Pending ({pendingCount})
        </button>
        <button
          onClick={() => setActiveTab('processed')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-all duration-300 border-b-2 ${
            activeTab === 'processed' ? 'text-slate-200 border-slate-200 bg-slate-800/50' : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          Procesate ({processedCount})
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-all duration-300 border-b-2 ${
            activeTab === 'all' ? 'text-blue-400 border-blue-400 bg-blue-500/10' : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          Toate ({approvals.length})
        </button>
      </div>

      {/* Approvals List */}
      <div className="space-y-4 mb-12">
        {filteredApprovals.map((approval) => (
          <div 
            key={approval.id} 
            className={`relative bg-slate-900/60 backdrop-blur-md border rounded-xl p-5 transition-all duration-300 ${
              approval.status === 'pending' ? 'border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.1)] animate-pulse hover:border-yellow-500/50 shadow-lg shadow-yellow-500/5' :
              approval.status === 'approved' ? 'border-emerald-500/30 opacity-75' : 'border-red-500/30 opacity-75'
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-lg font-bold text-white">{approval.id}</span>
                <span className={`px-2 py-0.5 text-xs font-bold uppercase tracking-wider rounded border ${
                  approval.status === 'pending' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' :
                  approval.status === 'approved' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                  'bg-red-500/20 text-red-300 border-red-500/30'
                }`}>
                  {approval.status === 'pending' ? 'Pending Decision' : approval.status === 'approved' ? 'Approved' : 'Denied'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                <Clock className="w-3 h-3" />
                Queued at {approval.queuedAt}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Worker & Target</p>
                <p className="text-sm text-slate-200 font-medium">{approval.worker}</p>
                <p className="text-sm font-mono text-blue-300">{approval.target}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Gate Type</p>
                <p className="text-sm text-slate-200">{approval.gateType}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Audit Trail</p>
                <p className="text-sm text-slate-300 flex items-center gap-2">
                  {approval.status === 'approved' ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : 
                   approval.status === 'denied' ? <XCircle className="w-4 h-4 text-red-400" /> : 
                   <AlertTriangle className="w-4 h-4 text-yellow-400" />}
                  {approval.auditTrail.action} <span className="text-slate-500">· {approval.auditTrail.timestamp}</span>
                </p>
              </div>
            </div>

            <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase">Acțiunea blocată ({approval.actionType})</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                  approval.severity === 'High' ? 'bg-red-500/20 text-red-300' :
                  approval.severity === 'Medium' ? 'bg-yellow-500/20 text-yellow-300' :
                  'bg-blue-500/20 text-blue-300'
                }`}>
                  {approval.severity}
                </span>
              </div>
              <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap break-all">{approval.actionDetails}</pre>
            </div>

            <div className="mb-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Motiv blocare</p>
              <p className="text-sm text-slate-300">{approval.reason}</p>
            </div>

            {approval.status === 'pending' && (
              <div className="flex gap-3 pt-4 border-t border-slate-800">
                <button 
                  onClick={() => handleAction(approval.id, 'approved')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600/80 to-emerald-500/80 text-white shadow-lg shadow-emerald-500/20 border-0 hover:shadow-emerald-500/40 hover:scale-[1.02] active:scale-95 rounded-lg text-sm font-medium transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/20"
                >
                  <CheckCircle className="w-4 h-4" /> Approve
                </button>
                <button 
                  onClick={() => handleAction(approval.id, 'denied')}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-600/80 to-red-500/80 text-white shadow-lg shadow-red-500/20 border-0 hover:shadow-red-500/40 hover:scale-[1.02] active:scale-95 rounded-lg text-sm font-medium transition-all duration-300 hover:shadow-lg hover:shadow-red-500/20"
                >
                  <XCircle className="w-4 h-4" /> Deny
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-300 rounded-lg text-sm font-medium transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20">
                  <Edit3 className="w-4 h-4" /> Modify Command
                </button>
              </div>
            )}
          </div>
        ))}
        
        {filteredApprovals.length === 0 && (
          <div className="text-center py-12 bg-slate-900/30 rounded-xl border border-slate-800 border-dashed">
            <CheckCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">Nu există cereri în această categorie.</p>
          </div>
        )}
      </div>

      {/* Shared Browser Takeover */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-blue-500/30 rounded-xl p-6 shadow-lg shadow-blue-500/5">
        <div className="flex items-center gap-3 mb-4">
          <Monitor className="w-6 h-6 text-blue-400" />
          <h2 className="text-xl font-bold text-white">Shared Browser Takeover</h2>
        </div>
        <p className="text-sm text-slate-400 mb-4">
          Sesiune interactivă izolată pentru provocări care necesită intervenție umană (CAPTCHA, 2FA, SSO).
        </p>
        
        <div className="bg-slate-950/80 rounded-lg border border-slate-800 p-8 text-center mb-4">
          <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Monitor className="w-8 h-8 text-slate-500" />
          </div>
          <p className="text-blue-300 font-mono text-sm mb-2">https://auth.corp.internal/challenge/mfa-verify</p>
          <p className="text-slate-400 text-sm mb-6">Waiting for operator to solve CAPTCHA/2FA</p>
          
          <div className="max-w-md mx-auto">
            <p className="text-xs text-slate-500 mb-4">
              Placeholder vizual pentru sesiunea noVNC / Chromium headless. După rezolvarea provocării de autentificare, apasă butonul de mai jos.
            </p>
            <button className="w-full px-6 py-3 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-300 rounded-lg text-sm font-medium transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20 flex items-center justify-center gap-2">
              <CheckCircle className="w-4 h-4" /> Hand Back to Agent
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
