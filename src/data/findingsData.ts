export type FindingSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type PoeLevel = 'Definitive' | 'Strong' | 'Moderate' | 'Preliminary';
export type FindingStatus = 'Verified' | 'Fixed' | 'Cannot Confirm';
export type RetestOutcome = 'Still reproducible' | 'Fixed' | 'Cannot Confirm' | 'Initial Verification';

export interface VerbatimQuote {
  id: string;
  source: string;
  excerpt: string;
}

export interface RetestHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  outcome: RetestOutcome;
  note: string;
}

export interface TrafficCapture {
  request: string;
  vulnerableResponse: string;
  patchedResponse: string;
  vulnerableStatus: string;
  patchedStatus: string;
  curlCommand: string;
  latencyMs: number;
  capturedAt: string;
}

export interface FindingRecord {
  id: string;
  severity: FindingSeverity;
  cvss: number;
  cwe: string;
  title: string;
  asset: string;
  poeLevel: PoeLevel;
  poeConfidence: number;
  status: FindingStatus;
  description: string;
  remediation: string;
  quotes: VerbatimQuote[];
  traffic: TrafficCapture;
  retestHistory: RetestHistoryEntry[];
  linkedTaskId?: string;
}

export const INITIAL_FINDINGS: FindingRecord[] = [
  {
    id: 'FND-001',
    severity: 'Critical',
    cvss: 9.1,
    cwe: 'CWE-89',
    title: 'Injecție SQL boolean/timing pe parametrul filter',
    asset: 'api.corp.internal/v2/orders',
    poeLevel: 'Definitive',
    poeConfidence: 97,
    status: 'Verified',
    linkedTaskId: 'TASK-042',
    description:
      'Parametrul de interogare `filter` trimis către endpoint-ul `/v2/orders` este concatenat în clauza SQL fără parametrizare. Probele diferențiale Read-Only și măsurătorile de latență confirmă evaluarea expresiilor SQL arbitrare.',
    remediation:
      'Înlocuiește concatenarea string-urilor SQL cu prepared statements / parameterized queries și aplică o listă strictă (allowlist) de câmpuri permise pentru filtrare.',
    quotes: [
      {
        id: 'Q-101',
        source: 'Recording Proxy · LOG-104 (02:16:12)',
        excerpt:
          '"debug_note":"query parser warning near token --; execution paused 4812ms"',
      },
      {
        id: 'Q-102',
        source: 'Worker 2 · Timing comparison',
        excerpt:
          'Baseline filter=status:open → 112ms (200 OK) | Probe pg_sleep(4) → 4812ms (200 OK)',
      },
    ],
    traffic: {
      request: `GET /v2/orders?filter=status:open'%20AND%20pg_sleep(4)-- HTTP/1.1\nHost: api.corp.internal\nAuthorization: Bearer [REDACTED]\nUser-Agent: SSociety-Worker/sandbox\nX-SSociety-Proxy: recording-active`,
      vulnerableResponse: `HTTP/1.1 200 OK\nContent-Type: application/json\nX-Response-Time: 4812ms\n\n{\n  "items": [],\n  "count": 0,\n  "debug_note": "query parser warning near token --"\n}`,
      patchedResponse: `HTTP/1.1 400 Bad Request\nContent-Type: application/json\nX-Response-Time: 19ms\n\n{\n  "error": "invalid_filter_syntax",\n  "message": "Parametrul filter acceptă doar cheia:valoare autorizată."\n}`,
      vulnerableStatus: '200 OK · 4812ms',
      patchedStatus: '400 Bad Request · 19ms',
      curlCommand: `curl -i -x http://127.0.0.1:8088 "https://api.corp.internal/v2/orders?filter=status:open'%20AND%20pg_sleep(4)--"`,
      latencyMs: 4812,
      capturedAt: '02:16:12',
    },
    retestHistory: [
      {
        id: 'RH-101',
        timestamp: '02:16:14',
        actor: 'Worker 2',
        outcome: 'Initial Verification',
        note: 'Anomalie temporală confirmată în două rulări consecutive Read-Only.',
      },
      {
        id: 'RH-102',
        timestamp: '02:18:40',
        actor: 'Retest Runner',
        outcome: 'Still reproducible',
        note: 'Întârzierea de ~4.8s persistă pe instanța staging curentă.',
      },
    ],
  },
  {
    id: 'FND-002',
    severity: 'High',
    cvss: 7.4,
    cwe: 'CWE-209',
    title: 'Expunere stack trace și versiuni interne pe răspuns 401',
    asset: 'telemetry.internal/api/ingest',
    poeLevel: 'Strong',
    poeConfidence: 88,
    status: 'Verified',
    description:
      'Cererile neautentificate către serviciul intern de telemetrie întorc detalii despre topologia clusterului și căile sursă ale runtime-ului în corpul erorii JSON.',
    remediation:
      'Dezactivează stack trace-urile detaliate în profilul de producție și normalizează mesajele 401 la un format generic cu correlation ID.',
    quotes: [
      {
        id: 'Q-201',
        source: 'Recording Proxy · LOG-088 (02:11:03)',
        excerpt:
          '"trace":"at AuthMiddleware (/srv/telemetry/dist/auth.js:94:18) [node-internal]"',
      },
    ],
    traffic: {
      request: `POST /api/ingest HTTP/1.1\nHost: telemetry.internal\nContent-Type: application/json\n\n{"batch":[]}`,
      vulnerableResponse: `HTTP/1.1 401 Unauthorized\nContent-Type: application/json\nX-Upstream-Node: tel-eu-west-03\n\n{\n  "error": "missing_token",\n  "trace": "at AuthMiddleware (/srv/telemetry/dist/auth.js:94:18)"\n}`,
      patchedResponse: `HTTP/1.1 401 Unauthorized\nContent-Type: application/json\n\n{\n  "error": "unauthorized",\n  "correlation_id": "req-91d4f2"\n}`,
      vulnerableStatus: '401 Unauthorized · 64ms',
      patchedStatus: '401 Unauthorized · 31ms',
      curlCommand: `curl -i -X POST -x http://127.0.0.1:8088 "https://telemetry.internal/api/ingest" -d '{"batch":[]}'`,
      latencyMs: 64,
      capturedAt: '02:11:03',
    },
    retestHistory: [
      {
        id: 'RH-201',
        timestamp: '02:11:05',
        actor: 'Worker 1',
        outcome: 'Initial Verification',
        note: 'Captură HTTP confirma expunerea căii de fișier și a header-ului X-Upstream-Node.',
      },
    ],
  },
  {
    id: 'FND-003',
    severity: 'High',
    cvss: 8.1,
    cwe: 'CWE-639',
    title: 'Control de acces incomplet (IDOR) pe descărcarea facturilor',
    asset: 'api.corp.internal/v2/invoices/{id}',
    poeLevel: 'Strong',
    poeConfidence: 92,
    status: 'Fixed',
    description:
      'Un utilizator autentificat cu rol standard a putut solicita metadatele unei facturi aparținând altui tenant modificând identificatorul numeric din URL.',
    remediation:
      'Validează apartenența resursei la `tenant_id` din token-ul JWT în stratul de autorizare înainte de interogarea bazei de date.',
    quotes: [
      {
        id: 'Q-301',
        source: 'Recording Proxy · Tenant B probe (01:49:22)',
        excerpt:
          '"invoice_id":"INV-90412","tenant_id":"acme-sandbox-02" returned HTTP 200 to caller tenant-01',
      },
    ],
    traffic: {
      request: `GET /v2/invoices/90412 HTTP/1.1\nHost: api.corp.internal\nAuthorization: Bearer [TENANT_01_REDACTED]`,
      vulnerableResponse: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "invoice_id": "INV-90412",\n  "tenant_id": "acme-sandbox-02",\n  "amount": 1240.00\n}`,
      patchedResponse: `HTTP/1.1 403 Forbidden\nContent-Type: application/json\n\n{\n  "error": "forbidden",\n  "message": "Nu aveți permisiunea să accesați această resursă."\n}`,
      vulnerableStatus: '200 OK · 89ms',
      patchedStatus: '403 Forbidden · 27ms',
      curlCommand: `curl -i -x http://127.0.0.1:8088 "https://api.corp.internal/v2/invoices/90412" -H "Authorization: Bearer [REDACTED]"`,
      latencyMs: 27,
      capturedAt: '02:04:18',
    },
    retestHistory: [
      {
        id: 'RH-301',
        timestamp: '01:49:24',
        actor: 'Worker 3',
        outcome: 'Initial Verification',
        note: 'Citire cross-tenant reproductibilă pe date de test izolate.',
      },
      {
        id: 'RH-302',
        timestamp: '01:58:10',
        actor: 'Retest Runner',
        outcome: 'Still reproducible',
        note: 'Patch-ul nu fusese încă propagat pe nodul secundar.',
      },
      {
        id: 'RH-303',
        timestamp: '02:04:18',
        actor: 'Retest Runner',
        outcome: 'Fixed',
        note: 'Răspuns HTTP 403 Forbidden returnat constant pentru identificatori din alt tenant.',
      },
    ],
  },
  {
    id: 'FND-004',
    severity: 'Medium',
    cvss: 5.8,
    cwe: 'CWE-770',
    title: 'Lipsă rate-limiting pentru interogări wildcard pe căutare',
    asset: 'api.corp.internal/v2/search',
    poeLevel: 'Moderate',
    poeConfidence: 76,
    status: 'Verified',
    description:
      'Endpoint-ul `/v2/search` acceptă secvențe consecutive de interogări complexe (`q=***`) fără header-e de throttling (`429 Too Many Requests`).',
    remediation:
      'Configurează rate limiting per API key/IP în API Gateway și respinge pattern-urile wildcard nerestricționate.',
    quotes: [
      {
        id: 'Q-401',
        source: 'Worker 3 · Burst summary (02:13:40)',
        excerpt: '60/60 requests completed with HTTP 200; p95 latency rose from 42ms to 690ms',
      },
    ],
    traffic: {
      request: `GET /v2/search?q=***&limit=100 HTTP/1.1\nHost: api.corp.internal\nUser-Agent: SSociety-Worker/sandbox`,
      vulnerableResponse: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "results": 100,\n  "took_ms": 690\n}`,
      patchedResponse: `HTTP/1.1 429 Too Many Requests\nRetry-After: 30\n\n{\n  "error": "rate_limited"\n}`,
      vulnerableStatus: '200 OK · 690ms',
      patchedStatus: '429 Too Many Requests · 11ms',
      curlCommand: `curl -i -x http://127.0.0.1:8088 "https://api.corp.internal/v2/search?q=***&limit=100"`,
      latencyMs: 690,
      capturedAt: '02:13:40',
    },
    retestHistory: [
      {
        id: 'RH-401',
        timestamp: '02:13:45',
        actor: 'Worker 3',
        outcome: 'Initial Verification',
        note: 'Degradare vizibilă a latenței p95 fără declanșarea limitei 429.',
      },
    ],
  },
  {
    id: 'FND-005',
    severity: 'Low',
    cvss: 3.1,
    cwe: 'CWE-200',
    title: 'Header X-Powered-By inconsistent în răspunsuri OPTIONS cache-uite',
    asset: 'auth.corp.internal/oauth/authorize',
    poeLevel: 'Preliminary',
    poeConfidence: 49,
    status: 'Cannot Confirm',
    linkedTaskId: 'TASK-041',
    description:
      'Într-o singură probă preflight OPTIONS a apărut un header de amprentare software, dar fenomenul nu s-a reprodus după invalidarea cache-ului edge.',
    remediation:
      'Elimină header-ul `X-Powered-By` atât din aplicația origin cât și din profilul proxy-ului CDN.',
    quotes: [
      {
        id: 'Q-501',
        source: 'Recording Proxy · Edge probe (02:09:50)',
        excerpt: 'X-Powered-By: Express (seen 1/5 responses; absent on direct origin check)',
      },
    ],
    traffic: {
      request: `OPTIONS /oauth/authorize HTTP/1.1\nHost: auth.corp.internal\nOrigin: https://portal.corp.internal`,
      vulnerableResponse: `HTTP/1.1 204 No Content\nX-Powered-By: Express\nAge: 412`,
      patchedResponse: `HTTP/1.1 204 No Content\nCache-Control: no-store`,
      vulnerableStatus: '204 No Content · 52ms',
      patchedStatus: '204 No Content · 34ms',
      curlCommand: `curl -i -X OPTIONS -x http://127.0.0.1:8088 "https://auth.corp.internal/oauth/authorize"`,
      latencyMs: 52,
      capturedAt: '02:09:50',
    },
    retestHistory: [
      {
        id: 'RH-501',
        timestamp: '02:09:55',
        actor: 'Worker 1',
        outcome: 'Cannot Confirm',
        note: 'Header absent la ultimele 4 verificări consecutive; posibil obiect vechi în cache.',
      },
    ],
  },
];
