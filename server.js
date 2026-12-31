// SSociety API Backend — Express proxy către Ollama + SSE streaming
// Rulează pe port 3001 (localhost only), protejat de Nginx reverse proxy
import express from 'express';
import { execSync } from 'child_process';
import { createServer } from 'http';

const app = express();
const server = createServer(app);
const PORT = process.env.SSOCIETY_API_PORT || 3001;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';

app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ssociety-api',
    ollama: OLLAMA_URL,
    timestamp: new Date().toISOString(),
  });
});

// Proxy către Ollama — chat/generate
app.post('/api/ollama/chat', async (req, res) => {
  try {
    const { model = 'qwen2.5-coder:7b', messages, options = {} } = req.body;
    const ollamaRes = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: false, options }),
    });
    if (!ollamaRes.ok) {
      const text = await ollamaRes.text();
      return res.status(ollamaRes.status).json({ error: text });
    }
    const data = await ollamaRes.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Ollama unreachable', detail: err.message });
  }
});

// Proxy către Ollama — streaming (SSE-like)
app.post('/api/ollama/generate', async (req, res) => {
  try {
    const { model = 'qwen2.5-coder:7b', prompt, stream = true, options = {} } = req.body;
    const ollamaRes = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, stream, options }),
    });
    if (!ollamaRes.ok) {
      const text = await ollamaRes.text();
      return res.status(ollamaRes.status).json({ error: text });
    }
    // Pipe streaming response directly
    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Transfer-Encoding', 'chunked');
    ollamaRes.body.pipe(res);
  } catch (err) {
    res.status(502).json({ error: 'Ollama unreachable', detail: err.message });
  }
});

// List models
app.get('/api/ollama/models', async (_req, res) => {
  try {
    const ollamaRes = await fetch(`${OLLAMA_URL}/api/tags`);
    const data = await ollamaRes.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Ollama unreachable', detail: err.message });
  }
});

// SSE endpoint — simulare evenimente în timp real (placeholder până la backend Go)
// Când backend-ul Go real va fi conectat, acest endpoint va fi înlocuit cu date reale
const SSE_CLIENTS = new Set();

app.get('/api/sse', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no', // Nginx: nu buffer-a SSE
  });
  res.write('data: {"type":"connected","timestamp":"' + new Date().toISOString() + '"}\n\n');
  SSE_CLIENTS.add(res);
  req.on('close', () => SSE_CLIENTS.delete(res));
});

// Helper pentru a trimite evenimente către toți clienții SSE
export function broadcastSSE(event) {
  const data = `data: ${JSON.stringify(event)}\n\n`;
  SSE_CLIENTS.forEach((client) => {
    try { client.write(data); } catch { SSE_CLIENTS.delete(client); }
  });
}

// Mock events loop — simulează activitate pentru demo
// Se oprește automat când nu sunt clienți conectați
let mockInterval = null;
const startMockEvents = () => {
  if (mockInterval) return;
  const events = [
    { type: 'worker_log', worker: 'Worker 1', message: 'Scanare porturi completată pe api.corp.internal' },
    { type: 'finding', id: 'FND-008', severity: 'medium', title: 'Missing security headers pe /v2/search' },
    { type: 'approval', id: 'APR-207', action: 'HTTP POST /admin/config', status: 'pending' },
    { type: 'scope_event', host: 'staging.corp.internal', action: 'auto-discovered via DNS' },
  ];
  let idx = 0;
  mockInterval = setInterval(() => {
    if (SSE_CLIENTS.size === 0) { clearInterval(mockInterval); mockInterval = null; return; }
    broadcastSSE({ ...events[idx % events.length], timestamp: new Date().toISOString() });
    idx++;
  }, 5000);
};

// Pornește mock events când primul client se conectează
const originalGet = app.handle.bind(app);
app.handle = function(req, res, out) {
  if (req.url === '/api/sse') startMockEvents();
  return originalGet(req, res, out);
};


// === LIVE TELEMETRY (backend-driven, sursa de adevăr pentru Header + KPI) ===
const liveTelemetry = {
  sandboxEnforced: true,
  sandboxProfile: 'seccomp-strict / rootless',
  sandboxNetworkPolicy: 'Allowlist In-Scope CIDR only',
  proxyActive: true,
  proxyListenAddr: '127.0.0.1:8088',
  proxyCapturedRequests: 1428,
  llmBudgetUsedUsd: 42.5,
  llmBudgetLimitUsd: 100,
  llmModel: 'qwen2.5-coder:7b',
  // KPI-uri Overview (simulare activitate autonomă)
  activeTasks: 14,
  verifiedFindings: 7,
  criticalFindings: 2,
  scopeEndpointsTested: 31,
  scopeEndpointsTotal: 40,
};

setInterval(() => {
  liveTelemetry.proxyCapturedRequests += Math.floor(Math.random() * 6) + 1;
  liveTelemetry.llmBudgetUsedUsd = Math.min(
    liveTelemetry.llmBudgetLimitUsd,
    +(liveTelemetry.llmBudgetUsedUsd + Math.random() * 0.25).toFixed(2)
  );
  if (Math.random() > 0.6 && liveTelemetry.scopeEndpointsTested < liveTelemetry.scopeEndpointsTotal) {
    liveTelemetry.scopeEndpointsTested += 1;
  }
  if (Math.random() > 0.85 && liveTelemetry.activeTasks > 0) {
    liveTelemetry.activeTasks -= 1;
    liveTelemetry.verifiedFindings += 1;
    if (Math.random() > 0.6) liveTelemetry.criticalFindings += 1;
  }
  broadcastSSE({ type: 'telemetry_update', ...liveTelemetry, timestamp: new Date().toISOString() });
}, 5000);

app.get('/api/telemetry', (_req, res) => {
  res.json(liveTelemetry);
});
// === END LIVE TELEMETRY ===
// === SCAN ENDPOINTS (verificări reale) ===
// Helper: validează domeniu (previne command injection)
function isValidDomain(domain) {
  return /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/.test(domain);
}

// Helper: execută comandă shell cu timeout
function execCommand(cmd, timeout = 10) {
  try {
    return execSync(cmd, { timeout: timeout * 1000, encoding: 'utf-8' }).trim();
  } catch (err) {
    return null;
  }
}

// DNS lookup
app.post('/api/scan/dns', (req, res) => {
  const { domain } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  try {
    const aRecords = execCommand(`dig +short ${domain} A`);
    const mxRecords = execCommand(`dig +short ${domain} MX`);
    const nsRecords = execCommand(`dig +short ${domain} NS`);
    const txtRecords = execCommand(`dig +short ${domain} TXT`);
    res.json({
      domain,
      dns: {
        A: aRecords ? aRecords.split('\n').filter(Boolean) : [],
        MX: mxRecords ? mxRecords.split('\n').filter(Boolean) : [],
        NS: nsRecords ? nsRecords.split('\n').filter(Boolean) : [],
        TXT: txtRecords ? txtRecords.split('\n').filter(Boolean) : [],
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Eroare DNS lookup', detail: err.message });
  }
});

// HTTP headers + status
app.post('/api/scan/http', (req, res) => {
  const { domain } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  try {
    const headers = execCommand(`curl -sI https://${domain} 2>&1 | head -n 20`);
    const statusCode = execCommand(`curl -s -o /dev/null -w "%{http_code}" https://${domain}`);
    const server = headers.match(/server:\s*(.+)/i)?.[1]?.trim() || 'Necunoscut';
    const poweredBy = headers.match(/x-powered-by:\s*(.+)/i)?.[1]?.trim() || null;
    const ssl = execCommand(`echo | openssl s_client -connect ${domain}:443 -servername ${domain} 2>/dev/null | openssl x509 -noout -dates 2>/dev/null`);
    res.json({
      domain,
      http: {
        statusCode: parseInt(statusCode) || 0,
        server,
        poweredBy,
        headers: headers.split('\n').filter(Boolean),
        ssl: ssl ? { valid: true, info: ssl } : { valid: false },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Eroare HTTP scan', detail: err.message });
  }
});

// Port scan (80, 443, 22, 21, 3306, 5432)
app.post('/api/scan/ports', (req, res) => {
  const { domain } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  const ports = [21, 22, 80, 443, 3306, 5432, 8080, 8443];
  const results = {};
  ports.forEach(port => {
    const isOpen = execCommand(`timeout 2 bash -c 'echo > /dev/tcp/${domain}/${port}' 2>&1`);
    results[port] = isOpen !== null;
  });
  res.json({
    domain,
    ports: results,
    timestamp: new Date().toISOString(),
  });
});

// WHOIS
app.post('/api/scan/whois', (req, res) => {
  const { domain } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  try {
    const whoisData = execCommand(`whois ${domain} 2>/dev/null`);
    const registrar = whoisData?.match(/Registrar:\s*(.+)/i)?.[1]?.trim() || null;
    const creationDate = whoisData?.match(/Creation Date:\s*(.+)/i)?.[1]?.trim() || null;
    const expirationDate = whoisData?.match(/Registry Expiry Date:\s*(.+)/i)?.[1]?.trim() || null;
    const nameServers = whoisData?.match(/Name Server:\s*(.+)/gi)?.map(ns => ns.split(':')[1].trim()) || [];
    res.json({
      domain,
      whois: {
        registrar,
        creationDate,
        expirationDate,
        nameServers,
        raw: whoisData?.substring(0, 2000) || null,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Eroare WHOIS', detail: err.message });
  }
});

// Security headers analysis
app.post('/api/scan/security', (req, res) => {
  const { domain } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  try {
    const headers = execCommand(`curl -sI https://${domain} 2>&1`);
    const securityHeaders = {
      'Strict-Transport-Security': headers.match(/strict-transport-security:\s*(.+)/i)?.[1]?.trim() || null,
      'X-Frame-Options': headers.match(/x-frame-options:\s*(.+)/i)?.[1]?.trim() || null,
      'X-Content-Type-Options': headers.match(/x-content-type-options:\s*(.+)/i)?.[1]?.trim() || null,
      'Content-Security-Policy': headers.match(/content-security-policy:\s*(.+)/i)?.[1]?.trim() || null,
      'X-XSS-Protection': headers.match(/x-xss-protection:\s*(.+)/i)?.[1]?.trim() || null,
      'Referrer-Policy': headers.match(/referrer-policy:\s*(.+)/i)?.[1]?.trim() || null,
    };
    const missing = Object.entries(securityHeaders).filter(([_, v]) => !v).map(([k]) => k);
    res.json({
      domain,
      security: {
        headers: securityHeaders,
        missing,
        score: Math.round(((6 - missing.length) / 6) * 100),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Eroare security scan', detail: err.message });
  }
});

// Full scan (toate verificările)
app.post('/api/scan/full', async (req, res) => {
  const { domain } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  try {
    const dns = execCommand(`dig +short ${domain} A`);
    const httpStatus = execCommand(`curl -s -o /dev/null -w "%{http_code}" https://${domain}`);
    const server = execCommand(`curl -sI https://${domain} 2>&1 | grep -i server:`)?.match(/server:\s*(.+)/i)?.[1]?.trim() || null;
    const ports = {};
    [80, 443].forEach(port => {
      const isOpen = execCommand(`timeout 2 bash -c 'echo > /dev/tcp/${domain}/${port}' 2>&1`);
      ports[port] = isOpen !== null;
    });
    const whois = execCommand(`whois ${domain} 2>/dev/null | grep -E "Registrar|Creation|Expir" | head -n 3`);
    res.json({
      domain,
      scan: {
        dns: dns ? dns.split('\n').filter(Boolean) : [],
        http: { statusCode: parseInt(httpStatus) || 0, server },
        ports,
        whois: whois?.split('\n').filter(Boolean) || [],
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Eroare full scan', detail: err.message });
  }
});
// === END SCAN ENDPOINTS ===
// === SAVED TARGETS + MONITORING ===
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const TARGETS_FILE = join(__dirname, 'data', 'saved-targets.json');

// Load saved targets
let savedTargets = [];
try {
  if (existsSync(TARGETS_FILE)) {
    savedTargets = JSON.parse(readFileSync(TARGETS_FILE, 'utf-8'));
  }
} catch (err) {
  console.warn('[Targets] Failed to load saved targets:', err.message);
}

function saveTargets() {
  writeFileSync(TARGETS_FILE, JSON.stringify(savedTargets, null, 2));
}

// GET /api/targets — list all saved targets
app.get('/api/targets', (req, res) => {
  res.json(savedTargets);
});

// POST /api/targets — save a new target
app.post('/api/targets', async (req, res) => {
  const { domain } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  if (savedTargets.find(t => t.domain === domain)) {
    return res.status(409).json({ error: 'Domeniu deja salvat' });
  }
  try {
    const dns = execCommand(`dig +short ${domain} A`);
    const httpStatus = execCommand(`curl -s -o /dev/null -w "%{http_code}" https://${domain}`);
    const ports = {};
    [21, 22, 80, 443].forEach(port => {
      const isOpen = execCommand(`timeout 2 bash -c 'echo > /dev/tcp/${domain}/${port}' 2>&1`);
      ports[port] = isOpen !== null;
    });
    const target = {
      domain,
      addedAt: new Date().toISOString(),
      lastScan: new Date().toISOString(),
      baseline: {
        dns: dns ? dns.split('\n').filter(Boolean) : [],
        httpStatus: parseInt(httpStatus) || 0,
        ports,
      },
      alerts: [],
    };
    savedTargets.push(target);
    saveTargets();
    res.json({ success: true, target });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la salvare', detail: err.message });
  }
});

// DELETE /api/targets/:domain — remove a target
app.delete('/api/targets/:domain', (req, res) => {
  const { domain } = req.params;
  savedTargets = savedTargets.filter(t => t.domain !== domain);
  saveTargets();
  res.json({ success: true });
});

// Monitoring loop — re-scan every 30 minutes
const MONITOR_INTERVAL = 30 * 60 * 1000; // 30 minutes
setInterval(async () => {
  if (savedTargets.length === 0) return;
  console.log(`[Monitoring] Re-scanning ${savedTargets.length} target(s)...`);
  for (const target of savedTargets) {
    try {
      const newDns = execCommand(`dig +short ${target.domain} A`);
      const newHttpStatus = execCommand(`curl -s -o /dev/null -w "%{http_code}" https://${target.domain}`);
      const newPorts = {};
      [21, 22, 80, 443].forEach(port => {
        const isOpen = execCommand(`timeout 2 bash -c 'echo > /dev/tcp/${target.domain}/${port}' 2>&1`);
        newPorts[port] = isOpen !== null;
      });
      const changes = [];
      const newDnsList = newDns ? newDns.split('\n').filter(Boolean) : [];
      if (JSON.stringify(newDnsList) !== JSON.stringify(target.baseline.dns)) {
        changes.push(`DNS changed: ${target.baseline.dns.join(', ')} → ${newDnsList.join(', ')}`);
      }
      if (parseInt(newHttpStatus) !== target.baseline.httpStatus) {
        changes.push(`HTTP status changed: ${target.baseline.httpStatus} → ${newHttpStatus}`);
      }
      Object.entries(newPorts).forEach(([port, open]) => {
        if (target.baseline.ports[port] !== open) {
          changes.push(`Port ${port} ${open ? 'OPENED' : 'CLOSED'}`);
        }
      });
      if (changes.length > 0) {
        const alert = {
          id: `ALERT-${Date.now()}`,
          domain: target.domain,
          changes,
          timestamp: new Date().toISOString(),
        };
        target.alerts.push(alert);
        target.lastScan = new Date().toISOString();
        target.baseline = {
          dns: newDnsList,
          httpStatus: parseInt(newHttpStatus) || 0,
          ports: newPorts,
        };
        saveTargets();
        broadcastSSE({ type: 'target_alert', ...alert });
        console.log(`[Monitoring] Alert for ${target.domain}:`, changes);
      } else {
        target.lastScan = new Date().toISOString();
        saveTargets();
      }
    } catch (err) {
      console.error(`[Monitoring] Error scanning ${target.domain}:`, err.message);
    }
  }
}, MONITOR_INTERVAL);
// === END SAVED TARGETS + MONITORING ===
// === FINDINGS + SCOPE ENDPOINTS (generate din saved targets) ===

// Helper: generează findings dintr-un target scanat
function generateFindingsFromTarget(target) {
  const findings = [];
  const { domain, baseline } = target;
  let findingId = 1;
  
  // Port 21 (FTP) OPEN
  if (baseline.ports && baseline.ports['21']) {
    findings.push({
      id: `FND-${domain}-001`,
      domain,
      severity: 'critical',
      title: 'Port 21 (FTP) deschis — trafic nesecurizat',
      description: 'FTP transmite credențialele și datele în clar. Atacatorii pot intercepta login-ul.',
      recommendation: 'Dezactivați FTP și folosiți SFTP (pe portul 22) sau SCP.',
      asset: domain,
      status: 'open',
      detectedAt: target.lastScan,
    });
  }
  
  // Port 22 (SSH) OPEN pe internet
  if (baseline.ports && baseline.ports['22']) {
    findings.push({
      id: `FND-${domain}-002`,
      domain,
      severity: 'high',
      title: 'Port 22 (SSH) expus pe internet',
      description: 'SSH este accesibil din exterior, vulnerabil la brute-force.',
      recommendation: 'Folosiți autentificare doar pe bază de chei, dezactivați login cu parolă, considerați port non-standard.',
      asset: domain,
      status: 'open',
      detectedAt: target.lastScan,
    });
  }
  
  // Security Score 0%
  if (target.security && target.security.score === 0) {
    findings.push({
      id: `FND-${domain}-003`,
      domain,
      severity: 'critical',
      title: 'Security Score 0% — lipsa totală a security headers',
      description: 'Niciun header de securitate configurat. Site-ul e vulnerabil la XSS, Clickjacking, MIME-sniffing.',
      recommendation: 'Configurați HSTS, X-Frame-Options, CSP, X-Content-Type-Options, X-XSS-Protection, Referrer-Policy.',
      asset: domain,
      status: 'open',
      detectedAt: target.lastScan,
    });
  }
  
  // Security Score < 50%
  if (target.security && target.security.score > 0 && target.security.score < 50) {
    findings.push({
      id: `FND-${domain}-004`,
      domain,
      severity: 'medium',
      title: `Security Score ${target.security.score}% — headers incomplete`,
      description: `Lipsesc header-ele: ${(target.security.missing || []).join(', ')}.`,
      recommendation: 'Adăugați header-ele lipsă în configurația serverului.',
      asset: domain,
      status: 'open',
      detectedAt: target.lastScan,
    });
  }
  
  // HTTP 301 fără HSTS
  if (baseline.httpStatus === 301 && (!target.security || !target.security.headers || !target.security.headers['Strict-Transport-Security'])) {
    findings.push({
      id: `FND-${domain}-005`,
      domain,
      severity: 'medium',
      title: 'Redirect 301 fără HSTS — posibil SSL stripping',
      description: 'Redirect-ul HTTP→HTTPS fără HSTS permite atacuri de tip SSL stripping.',
      recommendation: 'Adăugați header-ul Strict-Transport-Security cu includeSubDomains.',
      asset: domain,
      status: 'open',
      detectedAt: target.lastScan,
    });
  }
  
  // Server header expus
  if (target.http && target.http.server) {
    findings.push({
      id: `FND-${domain}-006`,
      domain,
      severity: 'low',
      title: `Information disclosure — server header expus (${target.http.server})`,
      description: 'Header-ul Server expune tehnologia folosită, facilitând atacurile țintite.',
      recommendation: 'Configurați server-ul să nu expună header-ul Server sau folosiți un reverse proxy.',
      asset: domain,
      status: 'open',
      detectedAt: target.lastScan,
    });
  }
  
  return findings;
}

// GET /api/findings — toate findings-urile din toate target-urile
app.get('/api/findings', (req, res) => {
  const allFindings = [];
  savedTargets.forEach(target => {
    const findings = generateFindingsFromTarget(target);
    allFindings.push(...findings);
  });
  res.json(allFindings);
});

// GET /api/scope — saved targets ca scope items
app.get('/api/scope', (req, res) => {
  const scopeItems = savedTargets.map((target, idx) => ({
    id: `scope-${idx + 1}`,
    type: 'root_domain',
    value: target.domain,
    status: 'in-scope',
    addedAt: new Date(target.addedAt).toLocaleString('ro-RO'),
    description: `Scanat automat — DNS: ${target.baseline.dns?.join(', ') || 'N/A'}`,
  }));
  res.json(scopeItems);
});

// POST /api/scope — adaugă asset în scope
app.post('/api/scope', (req, res) => {
  const { domain, type, description } = req.body;
  if (!domain || !isValidDomain(domain)) {
    return res.status(400).json({ error: 'Domeniu invalid' });
  }
  // Adăugăm în saved targets dacă nu există
  if (!savedTargets.find(t => t.domain === domain)) {
    savedTargets.push({
      domain,
      addedAt: new Date().toISOString(),
      lastScan: new Date().toISOString(),
      baseline: { dns: [], httpStatus: 0, ports: {} },
      alerts: [],
    });
    saveTargets();
  }
  res.json({ success: true, domain });
});
// === END FINDINGS + SCOPE ENDPOINTS ===
// === ENGAGEMENTS + TASKS ENDPOINTS (generate din saved targets) ===

// GET /api/engagements — generează engagement-uri din saved targets
app.get('/api/engagements', (req, res) => {
  const engagements = savedTargets.map((target, idx) => {
    const findings = generateFindingsFromTarget(target);
    const criticalCount = findings.filter(f => f.severity === 'critical').length;
    const totalTargets = 1; // fiecare target = 1 engagement
    
    // Calculăm progress bazat pe câte scanări s-au făcut
    const scanTypes = ['dns', 'http', 'ports', 'whois', 'security'];
    const completedScans = scanTypes.filter(type => target[type]).length;
    const progress = Math.round((completedScans / scanTypes.length) * 100);
    
    return {
      id: `ENG-${String(idx + 1).padStart(3, '0')}`,
      name: `Audit Securitate — ${target.domain}`,
      company: target.domain,
      status: progress === 100 ? 'completed' : 'active',
      targets: totalTargets,
      findings: findings.length,
      criticalFindings: criticalCount,
      progress: progress,
      startedAt: new Date(target.addedAt).toLocaleString('ro-RO'),
      lastActivity: new Date(target.lastScan).toLocaleString('ro-RO'),
      llmBudgetUsed: 0, // TODO: calculăm din actual usage
      llmBudgetLimit: 100,
      description: `Testare autonomă completă a infrastructurii ${target.domain}. Scope: ${target.domain}`,
    };
  });
  res.json(engagements);
});

// GET /api/tasks — generează task-uri din scanările targets
app.get('/api/tasks', (req, res) => {
  const tasks = [];
  let taskId = 1;
  
  savedTargets.forEach(target => {
    const scanTypes = [
      { type: 'dns', title: 'DNS Lookup', description: 'Rezolvare DNS și identificare IP-uri' },
      { type: 'http', title: 'HTTP Analysis', description: 'Analiză headers, status code, server info' },
      { type: 'ports', title: 'Port Scan', description: 'Verificare porturi deschise (21, 22, 80, 443, etc.)' },
      { type: 'whois', title: 'WHOIS Lookup', description: 'Informații domeniu, registrar, expiration' },
      { type: 'security', title: 'Security Headers', description: 'Analiză security headers și scor' },
    ];
    
    scanTypes.forEach(scan => {
      const isCompleted = !!target[scan.type];
      tasks.push({
        id: `TASK-${String(taskId).padStart(3, '0')}`,
        domain: target.domain,
        type: scan.type,
        title: `${scan.title} — ${target.domain}`,
        description: scan.description,
        status: isCompleted ? 'completed' : 'pending',
        worker: 'Worker 1',
        steps: [
          {
            id: `S-01`,
            title: 'Inițializare',
            status: isCompleted ? 'completed' : 'pending',
            commands: 1,
            estimatedCost: 0.05,
          },
          {
            id: `S-02`,
            title: 'Execuție scanare',
            status: isCompleted ? 'completed' : 'pending',
            commands: 2,
            estimatedCost: 0.15,
          },
          {
            id: `S-03`,
            title: 'Validare rezultate',
            status: isCompleted ? 'completed' : 'pending',
            commands: 1,
            estimatedCost: 0.10,
          },
        ],
        logs: isCompleted ? [
          {
            timestamp: target.lastScan,
            command: `${scan.type} scan ${target.domain}`,
            output: `Scan completed successfully`,
            exitCode: 0,
          }
        ] : [],
      });
      taskId++;
    });
  });
  
  res.json(tasks);
});
// === END ENGAGEMENTS + TASKS ENDPOINTS ===
// === GRAPHS + PROXY + APPROVALS ENDPOINTS ===

// GET /api/graphs — generează noduri și edges din saved targets
app.get('/api/graphs', (req, res) => {
  const assetNodes = [];
  const assetEdges = [];
  const explorationNodes = [];
  const explorationEdges = [];
  const anchorLinks = [];
  let nodeId = 1;
  
  savedTargets.forEach((target, tIdx) => {
    const domain = target.domain;
    const dns = target.baseline.dns || [];
    const ports = target.baseline.ports || {};
    const openPorts = Object.entries(ports).filter(([_, v]) => v).map(([k]) => k);
    
    // Asset node pentru domeniu
    const domainNodeId = `domain-${tIdx}`;
    assetNodes.push({
      id: domainNodeId,
      label: domain,
      kind: 'Root Domain',
      scope: 'in-scope',
      x: 200 + tIdx * 300,
      y: 100,
      r: 20,
      endpoints: openPorts.length,
      note: `DNS: ${dns.join(', ')} | Ports: ${openPorts.join(', ')}`,
    });
    
    // Noduri pentru fiecare port deschis
    openPorts.forEach((port, pIdx) => {
      const portNodeId = `port-${tIdx}-${pIdx}`;
      const services = {'21':'FTP','22':'SSH','80':'HTTP','443':'HTTPS','8080':'HTTP-Alt','8443':'HTTPS-Alt'};
      assetNodes.push({
        id: portNodeId,
        label: `Port ${port}`,
        kind: services[port] || 'Service',
        scope: 'in-scope',
        x: 200 + tIdx * 300 + (pIdx - openPorts.length/2) * 80,
        y: 250,
        r: 14,
        endpoints: 1,
        note: `${services[port] || 'Service'} pe portul ${port}`,
      });
      assetEdges.push({ from: domainNodeId, to: portNodeId });
    });
    
    // Exploration nodes pentru findings
    const findings = generateFindingsFromTarget(target);
    findings.forEach((finding, fIdx) => {
      const findingNodeId = `finding-${tIdx}-${fIdx}`;
      explorationNodes.push({
        id: findingNodeId,
        label: finding.severity.toUpperCase(),
        kind: 'Finding',
        scope: finding.severity === 'critical' ? 'critical' : 'in-scope',
        x: 500 + tIdx * 200,
        y: 100 + fIdx * 80,
        r: 12,
        endpoints: 1,
        note: finding.title,
      });
      anchorLinks.push({ from: findingNodeId, to: domainNodeId, dashed: true });
    });
  });
  
  res.json({
    assetNodes,
    assetEdges,
    explorationNodes,
    explorationEdges,
    anchorLinks,
  });
});

// GET /api/proxy — generează trafic proxy din scanările targets
app.get('/api/proxy', (req, res) => {
  const traffic = [];
  let trxId = 1;
  
  savedTargets.forEach(target => {
    const domain = target.domain;
    const dns = target.baseline.dns || [];
    const httpStatus = target.baseline.httpStatus || 0;
    const ports = target.baseline.ports || {};
    const openPorts = Object.entries(ports).filter(([_, v]) => v).map(([k]) => parseInt(k));
    
    // DNS lookup request
    traffic.push({
      id: `TRX-${String(trxId++).padStart(3, '0')}`,
      timestamp: new Date(target.lastScan).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      method: 'DNS',
      url: `dig +short ${domain} A`,
      host: domain,
      status: 200,
      size: dns.join(', ').length * 10,
      duration: 45,
      contentType: 'text/plain',
      direction: 'response',
      tags: ['dns-lookup', 'recon'],
      hasEvidence: false,
    });
    
    // HTTP request
    if (httpStatus > 0) {
      traffic.push({
        id: `TRX-${String(trxId++).padStart(3, '0')}`,
        timestamp: new Date(target.lastScan).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        method: 'HEAD',
        url: `https://${domain}/`,
        host: domain,
        status: httpStatus,
        size: 1024,
        duration: 120,
        contentType: 'text/html',
        direction: 'response',
        tags: ['http-scan', 'baseline'],
        hasEvidence: false,
      });
    }
    
    // Port scan requests
    openPorts.forEach(port => {
      const tags = ['port-scan'];
      let hasEvidence = false;
      if (port === 21) { tags.push('ftp-insecure'); hasEvidence = true; }
      if (port === 22) { tags.push('ssh-exposed'); hasEvidence = true; }
      
      traffic.push({
        id: `TRX-${String(trxId++).padStart(3, '0')}`,
        timestamp: new Date(target.lastScan).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        method: 'TCP',
        url: `${domain}:${port}`,
        host: domain,
        status: 200,
        size: 0,
        duration: 50 + Math.floor(Math.random() * 100),
        contentType: '-',
        direction: 'response',
        tags,
        hasEvidence,
      });
    });
    
    // Security scan
    if (target.security) {
      traffic.push({
        id: `TRX-${String(trxId++).padStart(3, '0')}`,
        timestamp: new Date(target.lastScan).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        method: 'SEC',
        url: `security-headers ${domain}`,
        host: domain,
        status: target.security.score >= 50 ? 200 : 403,
        size: 512,
        duration: 200,
        contentType: 'application/json',
        direction: 'response',
        tags: ['security-scan', target.security.score === 0 ? 'critical' : 'warning'],
        hasEvidence: target.security.score < 50,
      });
    }
  });
  
  res.json(traffic);
});

// GET /api/approvals — generează aprobări din finding-urile critice
app.get('/api/approvals', (req, res) => {
  const approvals = [];
  let aprId = 1;
  
  savedTargets.forEach(target => {
    const findings = generateFindingsFromTarget(target);
    findings.forEach(finding => {
      approvals.push({
        id: `APR-${String(aprId++).padStart(3, '0')}`,
        findingId: finding.id,
        domain: target.domain,
        action: finding.title,
        severity: finding.severity,
        status: 'pending',
        requestedAt: finding.detectedAt,
        requestedBy: 'AI Worker',
        description: finding.description,
        recommendation: finding.recommendation,
      });
    });
  });
  
  res.json(approvals);
});

// POST /api/approvals/:id — aprobă sau respinge
app.post('/api/approvals/:id', (req, res) => {
  const { id } = req.params;
  const { decision } = req.body; // 'approved' | 'denied'
  res.json({ success: true, id, decision });
});
// === END GRAPHS + PROXY + APPROVALS ENDPOINTS ===











server.listen(PORT, '127.0.0.1', () => {
  console.log(`[ssociety-api] Listening on http://127.0.0.1:${PORT}`);
  console.log(`[ssociety-api] Ollama proxy → ${OLLAMA_URL}`);
  console.log(`[ssociety-api] SSE endpoint → /api/sse`);
});
