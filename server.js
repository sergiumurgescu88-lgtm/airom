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





server.listen(PORT, '127.0.0.1', () => {
  console.log(`[ssociety-api] Listening on http://127.0.0.1:${PORT}`);
  console.log(`[ssociety-api] Ollama proxy → ${OLLAMA_URL}`);
  console.log(`[ssociety-api] SSE endpoint → /api/sse`);
});
