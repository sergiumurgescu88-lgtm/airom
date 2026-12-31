import React, { useState, useEffect } from 'react';
import { Shield, ShieldCheck, ShieldX, Plus, Trash2, AlertTriangle, CheckCircle, XCircle, Search } from 'lucide-react';

interface ScopeItem {
  id: string;
  type: 'root_domain' | 'subdomain' | 'ip' | 'cidr' | 'company';
  value: string;
  status: 'in-scope' | 'out-of-scope' | 'pending';
  addedAt: string;
  description?: string;
}

const INITIAL_SCOPE: ScopeItem[] = [
  { id: '1', type: 'root_domain', value: 'api.corp.internal', status: 'in-scope', addedAt: '2026-12-29 02:00:00', description: 'API principal - testare completă' },
  { id: '2', type: 'subdomain', value: 'auth.corp.internal', status: 'in-scope', addedAt: '2026-12-29 02:00:00', description: 'Serviciu OAuth2' },
  { id: '3', type: 'subdomain', value: 'admin.corp.internal', status: 'pending', addedAt: '2026-12-29 02:05:00', description: 'Consolă administrativă - necesită aprobare' },
  { id: '4', type: 'root_domain', value: 'assets-legacy.ext', status: 'out-of-scope', addedAt: '2026-12-29 02:00:00', description: 'Domeniu extern - blocare automată' },
  { id: '5', type: 'ip', value: '10.24.8.14', status: 'in-scope', addedAt: '2026-12-29 02:01:00', description: 'Server database intern' },
  { id: '6', type: 'cidr', value: '192.168.1.0/24', status: 'out-of-scope', addedAt: '2026-12-29 02:01:00', description: 'Rețea internă - acces interzis' },
];

export default function ScopeRules() {
  const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);

  // Fetch scope items reale din backend
  useEffect(() => {
    fetch('/api/scope')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setScopeItems(data);
        } else {
          setScopeItems(INITIAL_SCOPE);
        }
      })
      .catch(() => setScopeItems(INITIAL_SCOPE));
  }, []);
  const [newItem, setNewItem] = useState({ type: 'root_domain', value: '', description: '' });
  const [validationError, setValidationError] = useState('');
  const [testHost, setTestHost] = useState('');
  const [testResult, setTestResult] = useState<{ allowed: boolean; message: string } | null>(null);

  const validateInput = (type: string, value: string): boolean => {
    switch (type) {
      case 'root_domain':
      case 'subdomain':
        return /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/.test(value);
      case 'ip':
        return /^(\d{1,3}\.){3}\d{1,3}$/.test(value) && value.split('.').every(n => parseInt(n) <= 255);
      case 'cidr':
        return /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(value);
      case 'company':
        return value.length > 0 && value.length < 100;
      default:
        return false;
    }
  };

  const handleAddItem = () => {
    if (!validateInput(newItem.type, newItem.value)) {
      setValidationError(`Format invalid pentru ${newItem.type}. Verifică sintaxa.`);
      return;
    }
    
    const exists = scopeItems.find(item => item.value === newItem.value);
    if (exists) {
      setValidationError('Acest asset există deja în listă.');
      return;
    }

    const item: ScopeItem = {
      id: Date.now().toString(),
      type: newItem.type as any,
      value: newItem.value,
      status: 'in-scope',
      addedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
      description: newItem.description || undefined
    };

    setScopeItems([...scopeItems, item]);
    setNewItem({ type: 'root_domain', value: '', description: '' });
    setValidationError('');
  };

  const handleToggleStatus = (id: string) => {
    setScopeItems(scopeItems.map(item => {
      if (item.id === id) {
        const newStatus = item.status === 'in-scope' ? 'out-of-scope' : 'in-scope';
        return { ...item, status: newStatus };
      }
      return item;
    }));
  };

  const handleDeleteItem = (id: string) => {
    setScopeItems(scopeItems.filter(item => item.id !== id));
  };

  const handleTestScope = () => {
    if (!testHost) {
      setTestResult({ allowed: false, message: 'Introdu un hostname sau IP pentru testare.' });
      return;
    }

    const matchedItem = scopeItems.find(item => {
      if (item.type === 'root_domain' && testHost.endsWith(item.value)) return true;
      if (item.type === 'subdomain' && testHost === item.value) return true;
      if (item.type === 'ip' && testHost === item.value) return true;
      if (item.type === 'cidr') {
        // Simplificare: pentru demo, verificăm doar dacă IP-ul începe cu prefixul
        const [network, mask] = item.value.split('/');
        const networkPrefix = network.split('.').slice(0, parseInt(mask) / 8).join('.');
        return testHost.startsWith(networkPrefix);
      }
      return false;
    });

    if (matchedItem) {
      if (matchedItem.status === 'in-scope') {
        setTestResult({ allowed: true, message: `✓ HOST PERMIS: ${testHost} se află în scope-ul definit (${matchedItem.value}).` });
      } else if (matchedItem.status === 'out-of-scope') {
        setTestResult({ allowed: false, message: `✗ HOST BLOCAT: ${testHost} este marcat ca Out-of-Scope (${matchedItem.value}). Sandbox Guard va intercepta orice cerere.` });
      } else {
        setTestResult({ allowed: false, message: `⏳ HOST PENDING: ${testHost} necesită aprobare manuală (${matchedItem.value}).` });
      }
    } else {
      setTestResult({ allowed: false, message: `⚠ HOST NEDEFINIT: ${testHost} nu este în lista de scope. AI-ul va solicita aprobare înainte de acces.` });
    }
  };

  const inScopeCount = scopeItems.filter(i => i.status === 'in-scope').length;
  const outOfScopeCount = scopeItems.filter(i => i.status === 'out-of-scope').length;
  const pendingCount = scopeItems.filter(i => i.status === 'pending').length;

  return (
    <div className="text-slate-200 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight flex items-center gap-3">
          <Shield className="w-8 h-8 text-emerald-400" />
          Scope & Rules
        </h1>
        <p className="text-slate-400 max-w-3xl">
          Definirea strictă a domeniilor In-Scope (verde) și blocarea automată Out-of-Scope (roșu). 
          Orice asset neautorizat va fi interceptat de Sandbox Guard.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-900/60 backdrop-blur-md border border-emerald-500/30 rounded-xl p-5 shadow-lg shadow-emerald-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400 mb-1">In-Scope</p>
              <p className="text-3xl font-bold text-emerald-400">{inScopeCount}</p>
            </div>
            <ShieldCheck className="w-12 h-12 text-emerald-400/30" />
          </div>
          <p className="text-xs text-slate-500 mt-2">Asset-uri autorizate pentru testare</p>
        </div>

        <div className="bg-slate-900/60 backdrop-blur-md border border-red-500/30 rounded-xl p-5 shadow-lg shadow-red-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400 mb-1">Out-of-Scope</p>
              <p className="text-3xl font-bold text-red-400">{outOfScopeCount}</p>
            </div>
            <ShieldX className="w-12 h-12 text-red-400/30" />
          </div>
          <p className="text-xs text-slate-500 mt-2">Asset-uri blocate automat</p>
        </div>

        <div className="bg-slate-900/60 backdrop-blur-md border border-yellow-500/30 rounded-xl p-5 shadow-lg shadow-yellow-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400 mb-1">Pending Approval</p>
              <p className="text-3xl font-bold text-yellow-400">{pendingCount}</p>
            </div>
            <AlertTriangle className="w-12 h-12 text-yellow-400/30" />
          </div>
          <p className="text-xs text-slate-500 mt-2">Necesită aprobare manuală</p>
        </div>
      </div>

      {/* Test Scope Tool */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-6 mb-8">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-400" />
          Test Scope
        </h2>
        <p className="text-sm text-slate-400 mb-4">
          Verifică dacă un hostname sau IP este permis în scope-ul curent înainte de a lansa un test.
        </p>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="ex: api.corp.internal sau 10.24.8.14"
            className="flex-1 bg-slate-950/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all duration-300 font-mono"
            value={testHost}
            onChange={(e) => setTestHost(e.target.value)}
          />
          <button
            onClick={handleTestScope}
            className="px-6 py-2.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-300 rounded-lg text-sm font-medium transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20"
          >
            Testează
          </button>
        </div>
        {testResult && (
          <div className={`mt-4 p-4 rounded-lg border ${
            testResult.allowed 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}>
            <p className="text-sm font-mono">{testResult.message}</p>
          </div>
        )}
      </div>

      {/* Add New Scope Item */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-6 mb-8">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-emerald-400" />
          Adaugă Asset în Scope
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
          <select
            className="bg-slate-950/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all duration-300"
            value={newItem.type}
            onChange={(e) => setNewItem({ ...newItem, type: e.target.value })}
          >
            <option value="root_domain">Root Domain</option>
            <option value="subdomain">Subdomain</option>
            <option value="ip">IP Address</option>
            <option value="cidr">CIDR Range</option>
            <option value="company">Company</option>
          </select>
          <input
            type="text"
            placeholder={
              newItem.type === 'root_domain' ? 'ex: corp.internal' :
              newItem.type === 'subdomain' ? 'ex: api.corp.internal' :
              newItem.type === 'ip' ? 'ex: 10.24.8.14' :
              newItem.type === 'cidr' ? 'ex: 192.168.1.0/24' :
              'ex: Acme Corp'
            }
            className="md:col-span-2 bg-slate-950/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all duration-300 font-mono"
            value={newItem.value}
            onChange={(e) => setNewItem({ ...newItem, value: e.target.value })}
          />
          <button
            onClick={handleAddItem}
            className="px-6 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 rounded-lg text-sm font-medium transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/20"
          >
            Adaugă
          </button>
        </div>
        <input
          type="text"
          placeholder="Descriere opțională (ex: API principal - testare completă)"
          className="w-full bg-slate-950/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all duration-300"
          value={newItem.description}
          onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
        />
        {validationError && (
          <div className="mt-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
            <p className="text-sm text-red-300 flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              {validationError}
            </p>
          </div>
        )}
      </div>

      {/* Scope Items List */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4">
          Asset-uri Definite ({scopeItems.length})
        </h2>
        <div className="space-y-3">
          {scopeItems.map((item) => (
            <div
              key={item.id}
              className={`group relative bg-slate-950/50 border rounded-xl p-4 transition-all duration-300 hover:shadow-lg ${
                item.status === 'in-scope' 
                  ? 'border-emerald-500/30 hover:border-emerald-500/50 hover:shadow-emerald-500/10'
                  : item.status === 'out-of-scope'
                  ? 'border-red-500/30 hover:border-red-500/50 hover:shadow-red-500/10'
                  : 'border-yellow-500/30 hover:border-yellow-500/50 hover:shadow-yellow-500/10'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-2 py-0.5 text-xs font-bold uppercase tracking-wider rounded border ${
                      item.status === 'in-scope' 
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : item.status === 'out-of-scope'
                        ? 'bg-red-500/20 text-red-300 border-red-500/30'
                        : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                    }`}>
                      {item.status === 'in-scope' ? 'In-Scope' : item.status === 'out-of-scope' ? 'Out-of-Scope' : 'Pending'}
                    </span>
                    <span className="px-2 py-0.5 text-xs font-mono bg-slate-800/50 text-slate-400 rounded border border-slate-700/50">
                      {item.type.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-lg font-mono text-white mb-1">{item.value}</p>
                  {item.description && (
                    <p className="text-sm text-slate-400">{item.description}</p>
                  )}
                  <p className="text-xs text-slate-500 mt-2">Adăugat: {item.addedAt}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleStatus(item.id)}
                    className={`p-2 rounded-lg transition-all duration-300 ${
                      item.status === 'in-scope'
                        ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300'
                    }`}
                    title={item.status === 'in-scope' ? 'Mută la Out-of-Scope' : 'Mută la In-Scope'}
                  >
                    {item.status === 'in-scope' ? <ShieldX className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-2 bg-slate-800/50 hover:bg-red-500/20 text-slate-400 hover:text-red-300 rounded-lg transition-all duration-300"
                    title="Șterge"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
