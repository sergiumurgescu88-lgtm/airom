import React, { useState, useEffect } from 'react';
import { Search, Shield, Globe, Server, Lock, AlertTriangle, CheckCircle, Loader2, ExternalLink } from 'lucide-react';

interface ScanResult {
  dns?: any;
  http?: any;
  ports?: any;
  whois?: any;
  security?: any;
  timestamp?: string;
}

export function TargetAnalyzerPage() {
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dns' | 'http' | 'ports' | 'whois' | 'security'>('dns');
  const [savedTargets, setSavedTargets] = useState<any[]>([]);
  const [savingTarget, setSavingTarget] = useState(false);

  const runFullScan = async () => {
    if (!domain.trim()) {
      setError('Introdu un domeniu valid');
      return;
    }
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const [dnsRes, httpRes, portsRes, whoisRes, securityRes] = await Promise.all([
        fetch('/api/scan/dns', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain, consent: true }) }),
        fetch('/api/scan/http', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain, consent: true }) }),
        fetch('/api/scan/ports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain, consent: true }) }),
        fetch('/api/scan/whois', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain, consent: true }) }),
        fetch('/api/scan/security', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain, consent: true }) }),
      ]);
      const dns = await dnsRes.json();
      const http = await httpRes.json();
      const ports = await portsRes.json();
      const whois = await whoisRes.json();
      const security = await securityRes.json();
      if (dns.error || http.error) throw new Error(dns.error || http.error);
      setResults({ dns: dns.dns, http: http.http, ports: ports.ports, whois: whois.whois, security: security.security, timestamp: dns.timestamp });
    } catch (err: any) {
      setError(err.message || 'Eroare la scanare');
    } finally {
      setLoading(false);
    }
  };


  const generateReport = () => {
    if (!results) return;
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) return;
    
    const html = `<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8">
  <title>Raport Securitate - ${domain}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a202c; line-height: 1.6; margin: 40px; }
    .header { border-bottom: 3px solid #10b981; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { color: #064e3b; margin: 0; font-size: 28px; }
    .header p { color: #6b7280; margin: 5px 0 0; font-size: 14px; }
    .section { margin-bottom: 30px; page-break-inside: avoid; }
    .section h2 { color: #065f46; border-left: 4px solid #10b981; padding-left: 12px; font-size: 20px; }
    .finding { background: #fef2f2; border: 1px solid #fecaca; padding: 12px; border-radius: 6px; margin-bottom: 10px; }
    .finding.critical { background: #fee2e2; border-color: #f87171; }
    .finding.high { background: #ffedd5; border-color: #fdba74; }
    .finding.medium { background: #fef9c3; border-color: #fde047; }
    .finding.low { background: #f0fdf4; border-color: #86efac; }
    .finding-title { font-weight: bold; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; font-size: 14px; }
    th { background: #f3f4f6; }
    .score-box { display: inline-block; padding: 15px 25px; border-radius: 8px; font-size: 24px; font-weight: bold; color: white; margin: 10px 0; }
    .score-bad { background: #ef4444; } .score-warn { background: #f59e0b; } .score-good { background: #10b981; }
    .mono { font-family: 'Courier New', monospace; background: #f9fafb; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
    @media print { body { margin: 20px; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>🛡️ Raport Analiză Securitate</h1>
    <p><strong>Țintă:</strong> ${domain} | <strong>Data:</strong> ${new Date().toLocaleString('ro-RO')} | <strong>Generat de:</strong> SSociety Security Console</p>
  </div>

  <div class="section">
    <h2>1. Rezumat Executiv</h2>
    <p>Acest raport prezintă rezultatele analizei automate de securitate pentru domeniul <strong>${domain}</strong>. Analiza a inclus verificări DNS, HTTP, porturi deschise, informații WHOIS și headers de securitate.</p>
    <p><strong>Scor Securitate:</strong> <span class="score-box ${results.security?.score >= 80 ? 'score-good' : results.security?.score >= 50 ? 'score-warn' : 'score-bad'}">${results.security?.score || 0}%</span></p>
  </div>

  <div class="section">
    <h2>2. Finding-uri Critice & Recomandări</h2>
    ${(results.ports?.['21'] ? '<div class="finding critical"><div class="finding-title">🔴 CRITICAL: Port 21 (FTP) Deschis</div><p>FTP transmite datele (inclusiv parolele) în clar. <strong>Recomandare:</strong> Dezactivați FTP și folosiți SFTP (pe portul 22) sau SCP.</p></div>' : '')}
    ${(results.ports?.['22'] ? '<div class="finding high"><div class="finding-title">🟠 HIGH: Port 22 (SSH) Expus pe Internet</div><p>SSH este accesibil din exterior. <strong>Recomandare:</strong> Folosiți autentificare doar pe bază de chei, dezactivați login-ul cu parolă și considerați mutarea pe un port non-standard.</p></div>' : '')}
    ${(results.security?.score === 0 ? '<div class="finding critical"><div class="finding-title">🔴 CRITICAL: Lipsa Totală a Security Headers</div><p>Niciun header de securitate nu este configurat. Site-ul este vulnerabil la XSS, Clickjacking și MIME-sniffing. <strong>Recomandare:</strong> Configurați HSTS, X-Frame-Options, CSP, X-Content-Type-Options.</p></div>' : '')}
    ${results.security?.missing?.length > 0 && results.security?.score > 0 ? '<div class="finding medium"><div class="finding-title">🟡 MEDIUM: Security Headers Incomplete</div><p>Lipsesc header-ele: ' + results.security.missing.join(', ') + '.</p></div>' : ''}
  </div>

  <div class="section">
    <h2>3. Analiză DNS</h2>
    <table>
      <tr><th>Tip Record</th><th>Valori</th></tr>
      ${Object.entries(results.dns || {}).map(([type, records]) => '<tr><td><strong>' + type + '</strong></td><td class="mono">' + (records as string[]).join('<br>') + '</td></tr>').join('')}
    </table>
  </div>

  <div class="section">
    <h2>4. Analiză HTTP & Server</h2>
    <p><strong>Status Code:</strong> <span class="mono">${results.http?.statusCode}</span> | <strong>Server:</strong> <span class="mono">${results.http?.server}</span> | <strong>Tehnologie:</strong> <span class="mono">${results.http?.poweredBy || 'Necunoscut'}</span></p>
  </div>

  <div class="section">
    <h2>5. Porturi Scanate</h2>
    <table>
      <tr><th>Port</th><th>Status</th><th>Serviciu Standard</th></tr>
      ${Object.entries(results.ports || {}).map(([port, open]) => {
        const services: any = {'21':'FTP','22':'SSH','80':'HTTP','443':'HTTPS','3306':'MySQL','5432':'PostgreSQL','8080':'HTTP-Alt','8443':'HTTPS-Alt'};
        return '<tr><td>' + port + '</td><td style="color:' + (open ? '#dc2626' : '#6b7280') + ';font-weight:bold">' + (open ? 'OPEN' : 'CLOSED') + '</td><td>' + (services[port]||'N/A') + '</td></tr>';
      }).join('')}
    </table>
  </div>

  <div class="section">
    <h2>6. Informații WHOIS</h2>
    <p><strong>Registrar:</strong> ${results.whois?.registrar || 'N/A'}<br>
    <strong>Data Creării:</strong> ${results.whois?.creationDate || 'N/A'}<br>
    <strong>Data Expirării:</strong> ${results.whois?.expirationDate || 'N/A'}</p>
  </div>

  <div class="section no-print" style="margin-top:50px; text-align:center; color:#6b7280; font-size:12px;">
    <p>Apasă <strong>Ctrl+P</strong> (sau Cmd+P) pentru a salva acest raport ca PDF.</p>
    <p>Generat automat de SSociety Target Analyzer.</p>
  </div>
</body>
</html>`;
    reportWindow.document.write(html);
    reportWindow.document.close();
  };


  useEffect(() => {
    fetch('/api/targets')
      .then(r => r.json())
      .then(data => setSavedTargets(data))
      .catch(() => console.warn('[Targets] Failed to load'));
  }, []);

  // Ascultă SSE pentru alerte target
  useEffect(() => {
    let eventSource: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/sse');
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'target_alert') {
            setSavedTargets(prev => prev.map(t => 
              t.domain === data.domain 
                ? { ...t, alerts: [...(t.alerts || []), data], lastScan: data.timestamp }
                : t
            ));
          }
        } catch (e) {}
      };
    }
    return () => { if (eventSource) eventSource.close(); };
  }, []);


  const saveTarget = async () => {
    if (!domain.trim()) return;
    setSavingTarget(true);
    try {
      const res = await fetch('/api/targets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, consent: true }),
      });
      const data = await res.json();
      if (data.success) {
        setSavedTargets(prev => [...prev, data.target]);
      } else {
        alert(data.error || 'Eroare la salvare');
      }
    } catch (err) {
      alert('Eroare rețea');
    } finally {
      setSavingTarget(false);
    }
  };

  const deleteTarget = async (targetDomain: string) => {
    if (!confirm(`Ștergi ${targetDomain} din monitorizare?`)) return;
    try {
      await fetch(`/api/targets/${targetDomain}`, { method: 'DELETE' });
      setSavedTargets(prev => prev.filter(t => t.domain !== targetDomain));
    } catch (err) {
      alert('Eroare la ștergere');
    }
  };

  const tabs = [
    { id: 'dns', label: 'DNS', icon: Globe },
    { id: 'http', label: 'HTTP', icon: Server },
    { id: 'ports', label: 'Ports', icon: Lock },
    { id: 'whois', label: 'WHOIS', icon: Search },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div className="text-slate-200 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight flex items-center gap-3">
          <Shield className="w-8 h-8 text-emerald-400" />
          Target Analyzer
        </h1>
        <p className="text-slate-400 max-w-3xl">
          Analiză completă a infrastructurii țintă — DNS, HTTP, porturi, WHOIS și security headers.
        </p>
      </div>

      {/* Input Section */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-6 mb-6">
        <label className="block text-xs text-slate-400 uppercase tracking-wider mb-2">Domeniu țintă</label>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="ex: g4trade.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runFullScan()}
            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 font-mono"
          />
          <button
            onClick={runFullScan}
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 rounded-lg text-sm font-medium transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? 'Scanare...' : 'Full Scan'}
          </button>
        </div>
        {error && (
          <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      {results && (
        <>
          <div className="flex justify-end gap-2 mb-4">
            <button
              onClick={saveTarget}
              disabled={savingTarget}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 rounded-lg text-sm font-medium transition-all disabled:opacity-50"
            >
              {savingTarget ? '⏳' : '💾'} Save Target
            </button>
            <button
              onClick={generateReport}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-300 rounded-lg text-sm font-medium transition-all"
            >
              📄 Export Raport PDF
            </button>
          </div>
          {/* Tabs */}
          <div className="flex gap-2 mb-6 border-b border-slate-800">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all border-b-2 ${
                    activeTab === tab.id
                      ? 'border-emerald-500 text-emerald-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-6">
            {activeTab === 'dns' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-400" />
                  DNS Records
                </h3>
                {Object.entries(results.dns || {}).map(([type, records]: [string, any]) => (
                  <div key={type}>
                    <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">{type} Records</p>
                    <div className="space-y-1">
                      {(records as string[]).map((record, idx) => (
                        <div key={idx} className="font-mono text-sm text-slate-200 bg-slate-950/50 px-3 py-2 rounded border border-slate-800">
                          {record}
                        </div>
                      ))}
                      {(records as string[]).length === 0 && (
                        <p className="text-sm text-slate-500 italic">Niciun record găsit</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'http' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Server className="w-5 h-5 text-emerald-400" />
                  HTTP Response
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800">
                    <p className="text-xs text-slate-400 mb-1">Status Code</p>
                    <p className={`text-2xl font-bold font-mono ${results.http?.statusCode === 200 ? 'text-emerald-400' : 'text-yellow-400'}`}>
                      {results.http?.statusCode}
                    </p>
                  </div>
                  <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800">
                    <p className="text-xs text-slate-400 mb-1">Server</p>
                    <p className="text-lg font-semibold text-white">{results.http?.server || 'Necunoscut'}</p>
                  </div>
                  {results.http?.poweredBy && (
                    <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800 col-span-2">
                      <p className="text-xs text-slate-400 mb-1">Powered By</p>
                      <p className="text-sm font-mono text-slate-200">{results.http.poweredBy}</p>
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">All Headers</p>
                  <div className="space-y-1 max-h-64 overflow-y-auto">
                    {results.http?.headers?.map((header: string, idx: number) => (
                      <div key={idx} className="font-mono text-xs text-slate-300 bg-slate-950/50 px-3 py-1.5 rounded border border-slate-800">
                        {header.replace('\r', '')}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ports' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Lock className="w-5 h-5 text-emerald-400" />
                  Open Ports
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(results.ports || {}).map(([port, open]: [string, any]) => (
                    <div key={port} className={`rounded-lg p-4 border ${open ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-950/50 border-slate-800'}`}>
                      <p className="text-xs text-slate-400 mb-1">Port {port}</p>
                      <p className={`text-lg font-bold ${open ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {open ? 'OPEN' : 'CLOSED'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'whois' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Search className="w-5 h-5 text-emerald-400" />
                  WHOIS Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.whois?.registrar && (
                    <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800">
                      <p className="text-xs text-slate-400 mb-1">Registrar</p>
                      <p className="text-sm text-slate-200">{results.whois.registrar}</p>
                    </div>
                  )}
                  {results.whois?.creationDate && (
                    <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800">
                      <p className="text-xs text-slate-400 mb-1">Creation Date</p>
                      <p className="text-sm text-slate-200">{results.whois.creationDate}</p>
                    </div>
                  )}
                  {results.whois?.expirationDate && (
                    <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800">
                      <p className="text-xs text-slate-400 mb-1">Expiration Date</p>
                      <p className="text-sm text-slate-200">{results.whois.expirationDate}</p>
                    </div>
                  )}
                  {results.whois?.nameServers && results.whois.nameServers.length > 0 && (
                    <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800 md:col-span-2">
                      <p className="text-xs text-slate-400 mb-2">Name Servers</p>
                      <div className="space-y-1">
                        {results.whois.nameServers.map((ns: string, idx: number) => (
                          <p key={idx} className="font-mono text-sm text-slate-200">{ns}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-400" />
                  Security Headers
                </h3>
                <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-slate-400">Security Score</p>
                    <p className={`text-3xl font-bold ${results.security?.score >= 80 ? 'text-emerald-400' : results.security?.score >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {results.security?.score || 0}%
                    </p>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${results.security?.score >= 80 ? 'bg-emerald-500' : results.security?.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                      style={{ width: `${results.security?.score || 0}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  {Object.entries(results.security?.headers || {}).map(([header, value]: [string, any]) => (
                    <div key={header} className={`flex items-center justify-between p-3 rounded-lg border ${value ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                      <div className="flex items-center gap-2">
                        {value ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
                        <span className="text-sm font-mono text-slate-200">{header}</span>
                      </div>
                      <span className={`text-xs ${value ? 'text-emerald-300' : 'text-red-300'}`}>
                        {value ? 'Present' : 'Missing'}
                      </span>
                    </div>
                  ))}
                </div>
                {results.security?.missing && results.security.missing.length > 0 && (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                    <p className="text-xs text-yellow-300 mb-2">Missing Headers (recomandate):</p>
                    <ul className="list-disc list-inside text-sm text-yellow-200 space-y-1">
                      {results.security.missing.map((header: string, idx: number) => (
                        <li key={idx}>{header}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Timestamp */}
          <p className="text-xs text-slate-500 mt-4 text-right">
            Scan completed: {new Date(results.timestamp || '').toLocaleString('ro-RO')}
          </p>
        </>
      )}


      {/* Saved Targets Section */}
      {savedTargets.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            Saved Targets ({savedTargets.length})
          </h2>
          <div className="space-y-3">
            {savedTargets.map((target) => (
              <div key={target.domain} className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{target.domain}</h3>
                    <p className="text-xs text-slate-400">
                      Added: {new Date(target.addedAt).toLocaleString('ro-RO')} · Last scan: {new Date(target.lastScan).toLocaleString('ro-RO')}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteTarget(target.domain)}
                    className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300 rounded text-xs font-medium transition-all"
                  >
                    🗑️ Delete
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-3">
                  <div className="bg-slate-950/50 rounded p-2 border border-slate-800">
                    <p className="text-slate-400 mb-1">DNS</p>
                    <p className="font-mono text-slate-200">{target.baseline.dns?.join(', ') || 'N/A'}</p>
                  </div>
                  <div className="bg-slate-950/50 rounded p-2 border border-slate-800">
                    <p className="text-slate-400 mb-1">HTTP Status</p>
                    <p className="font-mono text-slate-200">{target.baseline.httpStatus}</p>
                  </div>
                  <div className="bg-slate-950/50 rounded p-2 border border-slate-800">
                    <p className="text-slate-400 mb-1">Open Ports</p>
                    <p className="font-mono text-slate-200">
                      {Object.entries(target.baseline.ports || {}).filter(([_, v]) => v).map(([k]) => k).join(', ') || 'None'}
                    </p>
                  </div>
                  <div className="bg-slate-950/50 rounded p-2 border border-slate-800">
                    <p className="text-slate-400 mb-1">Alerts</p>
                    <p className="font-mono text-emerald-400">{target.alerts?.length || 0}</p>
                  </div>
                </div>
                {target.alerts && target.alerts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400 uppercase tracking-wider">Recent Alerts</p>
                    {target.alerts.slice(-3).map((alert: any, idx: number) => (
                      <div key={idx} className="bg-yellow-500/10 border border-yellow-500/30 rounded p-2 text-xs">
                        <p className="text-yellow-200 font-medium">{new Date(alert.timestamp).toLocaleString('ro-RO')}</p>
                        <ul className="list-disc list-inside text-yellow-100 mt-1">
                          {alert.changes.map((change: string, cidx: number) => (
                            <li key={cidx}>{change}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!results && !loading && (
        <div className="text-center py-16 bg-slate-900/30 rounded-xl border border-slate-800 border-dashed">
          <Shield className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg mb-2">Introdu un domeniu și apasă Full Scan</p>
          <p className="text-slate-500 text-sm">Vei primi analiză completă: DNS, HTTP, porturi, WHOIS și security headers</p>
        </div>
      )}
    </div>
  );
}
