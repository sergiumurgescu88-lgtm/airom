import React, { useState } from 'react';
import { ShieldCheck, Shield, Lock, Network, HardDrive, Terminal, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface PolicyRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: 'network' | 'filesystem' | 'process' | 'runtime';
  severity: 'critical' | 'high' | 'medium';
}

const INITIAL_RULES: PolicyRule[] = [
  { id: 'R-001', name: 'Egress Network Block', description: 'Blochează toate conexiunile outbound neautorizate. Doar host-urile din scope pot fi accesate prin proxy.', enabled: true, category: 'network', severity: 'critical' },
  { id: 'R-002', name: 'Landlock Filesystem', description: 'Restricționează accesul la fișiere folosind Landlock LSM. Doar /workspace, /tmp, /home/exec sunt writabile.', enabled: true, category: 'filesystem', severity: 'high' },
  { id: 'R-003', name: 'seccomp-bpf Strict', description: 'Filtrare syscall-uri prin seccomp. Doar ~80 syscall-uri esențiale permise (read, write, open, close, etc.).', enabled: true, category: 'process', severity: 'critical' },
  { id: 'R-004', name: 'No New Privileges', description: 'Previne escaladarea privilegiilor prin setuid/setgid binaries.', enabled: true, category: 'process', severity: 'high' },
  { id: 'R-005', name: 'Read-Only Root FS', description: 'Sistemul de fișiere root este montat read-only. Doar volumele explicite sunt writabile.', enabled: true, category: 'filesystem', severity: 'medium' },
  { id: 'R-006', name: 'Drop All Capabilities', description: 'Toate Linux capabilities sunt dropped. Doar cele explicit whitelist-ate sunt adăugate înapoi.', enabled: true, category: 'runtime', severity: 'critical' },
  { id: 'R-007', name: 'DNS Resolution Block', description: 'Blochează rezolvarea DNS internă. Doar proxy-ul SSociety poate rezolva hostname-uri.', enabled: false, category: 'network', severity: 'high' },
  { id: 'R-008', name: 'Shared Memory Isolation', description: 'Izolează /dev/shm per container. Previne side-channel attacks prin memorie partajată.', enabled: true, category: 'runtime', severity: 'medium' },
];

const SECURITY_PROFILES = [
  { id: 'strict', name: 'Strict (Production)', description: 'Toate regulile activate. Egress blocat implicit. Recomandat pentru medii de producție.', rulesEnabled: 7, color: 'emerald' },
  { id: 'balanced', name: 'Balanced (Staging)', description: 'Reguli critice activate. DNS și shared memory permise. Recomandat pentru staging.', rulesEnabled: 5, color: 'yellow' },
  { id: 'permissive', name: 'Permissive (Lab)', description: 'Doar regulile critice activate. Permite egress și filesystem write extins. Doar pentru laboratoare izolate.', rulesEnabled: 3, color: 'red' },
];

export function SandboxPolicyPage() {
  const [rules, setRules] = useState<PolicyRule[]>(INITIAL_RULES);
  const [activeProfile, setActiveProfile] = useState('strict');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const toggleRule = (id: string) => {
    setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  };

  const applyProfile = (profileId: string) => {
    setActiveProfile(profileId);
    const profile = SECURITY_PROFILES.find(p => p.id === profileId);
    if (!profile) return;
    
    setRules(prev => prev.map((r, idx) => {
      if (r.severity === 'critical') return { ...r, enabled: true };
      if (profileId === 'strict') return { ...r, enabled: true };
      if (profileId === 'balanced') return { ...r, enabled: idx < 5 };
      if (profileId === 'permissive') return { ...r, enabled: r.severity === 'critical' };
      return r;
    }));
  };

  const filteredRules = categoryFilter === 'all' 
    ? rules 
    : rules.filter(r => r.category === categoryFilter);

  const enabledCount = rules.filter(r => r.enabled).length;
  const criticalEnabled = rules.filter(r => r.enabled && r.severity === 'critical').length;

  const getSeverityBadge = (severity: string) => {
    const styles = {
      critical: 'bg-red-500/20 text-red-300 border-red-500/30',
      high: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
      medium: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    };
    return <span className={`px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold rounded border ${styles[severity as keyof typeof styles]}`}>{severity}</span>;
  };

  const getCategoryIcon = (category: string) => {
    const icons = { network: Network, filesystem: HardDrive, process: Terminal, runtime: Lock };
    const Icon = icons[category as keyof typeof icons] || Shield;
    return <Icon className="w-4 h-4 text-slate-400" />;
  };

  return (
    <div className="text-slate-200 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-emerald-400" />
          Sandbox Policy
        </h1>
        <p className="text-slate-400 max-w-3xl">
          Politici de izolare container, limite egress și reguli de protecție a rețelei pentru workeri.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-900/60 backdrop-blur-md border border-emerald-500/30 rounded-xl p-5 shadow-lg shadow-emerald-500/10">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Active Profile</p>
          <p className="text-2xl font-bold text-emerald-400 capitalize">{activeProfile}</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Rules Enabled</p>
          <p className="text-3xl font-bold text-white font-mono">{enabledCount}<span className="text-slate-500 text-lg">/{rules.length}</span></p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-red-500/30 rounded-xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Critical Active</p>
          <p className="text-3xl font-bold text-red-400 font-mono">{criticalEnabled}</p>
        </div>
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Isolation Level</p>
          <p className="text-2xl font-bold text-white">{Math.round((enabledCount / rules.length) * 100)}%</p>
        </div>
      </div>

      {/* Security Profiles */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-400" />
          Security Profiles
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SECURITY_PROFILES.map((profile) => (
            <button
              key={profile.id}
              onClick={() => applyProfile(profile.id)}
              className={`text-left p-5 rounded-xl border transition-all duration-300 ${
                activeProfile === profile.id
                  ? profile.color === 'emerald' ? 'bg-emerald-500/10 border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                  : profile.color === 'yellow' ? 'bg-yellow-500/10 border-yellow-500/50 shadow-lg shadow-yellow-500/10'
                  : 'bg-red-500/10 border-red-500/50 shadow-lg shadow-red-500/10'
                  : 'bg-slate-900/60 border-slate-700/50 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-white">{profile.name}</h3>
                {activeProfile === profile.id && <CheckCircle className={`w-5 h-5 ${profile.color === 'emerald' ? 'text-emerald-400' : profile.color === 'yellow' ? 'text-yellow-400' : 'text-red-400'}`} />}
              </div>
              <p className="text-xs text-slate-400 mb-3">{profile.description}</p>
              <p className="text-xs font-mono text-slate-300">{profile.rulesEnabled} rules enabled</p>
            </button>
          ))}
        </div>
      </div>

      {/* Rules Filter */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <span className="text-xs text-slate-400 uppercase tracking-wider mr-2">Filter:</span>
        {['all', 'network', 'filesystem', 'process', 'runtime'].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded text-xs font-medium uppercase tracking-wider transition-all border ${
              categoryFilter === cat
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : 'bg-slate-900/40 text-slate-400 border-slate-700/50 hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Rules List */}
      <div className="space-y-3">
        {filteredRules.map((rule) => (
          <div
            key={rule.id}
            className={`group bg-slate-900/60 backdrop-blur-md border rounded-xl p-5 transition-all duration-300 ${
              rule.enabled 
                ? 'border-emerald-500/30 hover:border-emerald-500/50' 
                : 'border-slate-700/50 opacity-60 hover:opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1">
                <div className="mt-1">{getCategoryIcon(rule.category)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-mono text-xs text-slate-500">{rule.id}</span>
                    {getSeverityBadge(rule.severity)}
                    <span className="text-xs text-slate-500 capitalize">· {rule.category}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mb-1">{rule.name}</h3>
                  <p className="text-sm text-slate-400">{rule.description}</p>
                </div>
              </div>
              <button
                onClick={() => toggleRule(rule.id)}
                role="switch"
                aria-checked={rule.enabled}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                  rule.enabled ? 'border-emerald-500/70 bg-emerald-500/30' : 'border-slate-600 bg-slate-800'
                }`}
              >
                <span className={`inline-block h-4 w-4 rounded-full transition-transform duration-200 ${
                  rule.enabled ? 'translate-x-[22px] bg-emerald-400' : 'translate-x-[3px] bg-slate-500'
                }`} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Info Banner */}
      <div className="mt-8 p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-blue-200 font-medium mb-1">Notă de securitate</p>
          <p className="text-xs text-blue-300/80">
            Modificările la Sandbox Policy se aplică doar workerilor noi porniți după salvare. Workerii activi continuă cu politica curentă până la terminare. Regulile critice (egress, seccomp) nu pot fi dezactivate în profilul Strict.
          </p>
        </div>
      </div>
    </div>
  );
}
