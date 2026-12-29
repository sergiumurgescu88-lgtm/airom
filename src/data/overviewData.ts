import type { RouteId } from '@/src/types/navigation';

export type ActivitySeverity = 'ai' | 'critical' | 'approval' | 'scope' | 'blocked';

export interface ActivityEvent {
  id: string;
  timestamp: string;
  worker: string;
  message: string;
  target: string;
  detail: string;
  severity: ActivitySeverity;
  targetRoute: RouteId;
  actionLabel: string;
}

export type GraphNodeStatus = 'in-scope' | 'ai-active' | 'critical' | 'pending' | 'out-of-scope';

export interface GraphNode {
  id: string;
  label: string;
  kind: string;
  status: GraphNodeStatus;
  x: number;
  y: number;
  r: number;
  endpoints: number;
  note: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  dashed?: boolean;
}

export const COVERAGE_NODES: GraphNode[] = [
  {
    id: 'gateway',
    label: 'api.corp.internal',
    kind: 'API Gateway',
    status: 'in-scope',
    x: 340,
    y: 165,
    r: 18,
    endpoints: 14,
    note: 'Punct principal de intrare · 12/14 endpoint-uri verificate.',
  },
  {
    id: 'auth',
    label: 'auth.corp.internal',
    kind: 'Identity Provider',
    status: 'in-scope',
    x: 195,
    y: 95,
    r: 14,
    endpoints: 6,
    note: 'Fluxuri OAuth2/JWT validate în sandbox.',
  },
  {
    id: 'orders',
    label: '/v2/orders',
    kind: 'REST Service',
    status: 'critical',
    x: 495,
    y: 105,
    r: 15,
    endpoints: 8,
    note: 'Worker 2 a raportat posibilă injecție SQL pe parametrul filter.',
  },
  {
    id: 'billing',
    label: 'billing-worker',
    kind: 'Internal Worker',
    status: 'ai-active',
    x: 475,
    y: 255,
    r: 14,
    endpoints: 5,
    note: 'Analiză activă a controlului de acces pe webhook-uri.',
  },
  {
    id: 'admin',
    label: 'admin.corp.internal',
    kind: 'Admin Console',
    status: 'pending',
    x: 205,
    y: 250,
    r: 14,
    endpoints: 7,
    note: 'Testele de privilegiere așteaptă aprobare Human-in-the-Loop.',
  },
  {
    id: 'cdn',
    label: 'assets-legacy.ext',
    kind: 'External Host',
    status: 'out-of-scope',
    x: 95,
    y: 170,
    r: 12,
    endpoints: 0,
    note: 'Blocat automat de politica de egress a sandbox-ului.',
  },
  {
    id: 'search',
    label: '/v2/search',
    kind: 'Query Endpoint',
    status: 'ai-active',
    x: 590,
    y: 185,
    r: 12,
    endpoints: 4,
    note: 'Enumerare parametri și payload-uri de fuzzing în curs.',
  },
  {
    id: 'storage',
    label: 's3-invoices',
    kind: 'Object Store',
    status: 'in-scope',
    x: 345,
    y: 65,
    r: 11,
    endpoints: 3,
    note: 'Permisiuni verificate, niciun acces anonim detectat.',
  },
  {
    id: 'metrics',
    label: 'telemetry.internal',
    kind: 'Observability',
    status: 'critical',
    x: 345,
    y: 295,
    r: 12,
    endpoints: 5,
    note: 'Header intern expus în răspunsul 401; necesită triaj.',
  },
];

export const COVERAGE_EDGES: GraphEdge[] = [
  { from: 'gateway', to: 'auth' },
  { from: 'gateway', to: 'orders' },
  { from: 'gateway', to: 'billing' },
  { from: 'gateway', to: 'admin' },
  { from: 'gateway', to: 'storage' },
  { from: 'gateway', to: 'metrics' },
  { from: 'orders', to: 'search' },
  { from: 'orders', to: 'storage', dashed: true },
  { from: 'auth', to: 'cdn', dashed: true },
  { from: 'billing', to: 'metrics' },
  { from: 'admin', to: 'auth' },
];

export const INITIAL_ACTIVITY_EVENTS: ActivityEvent[] = [
  {
    id: 'evt-101',
    timestamp: '02:16:12',
    worker: 'Worker 2',
    message: 'a detectat o potențială injecție SQL',
    target: 'POST /v2/orders?filter=...',
    detail: 'Răspuns întârziat cu 4.8s pe payload boolean-based. Capturat prin Recording Proxy pentru verificare manuală.',
    severity: 'critical',
    targetRoute: 'findings',
    actionLabel: 'Vezi Findings',
  },
  {
    id: 'evt-102',
    timestamp: '02:15:48',
    worker: 'Approval Gate',
    message: 'a suspendat temporar testarea pe consola de administrare',
    target: 'admin.corp.internal',
    detail: 'Acțiunea depășește nivelul automat Read-Only și necesită aprobare din coada Human-in-the-Loop.',
    severity: 'approval',
    targetRoute: 'approvals',
    actionLabel: 'Deschide aprobări',
  },
  {
    id: 'evt-103',
    timestamp: '02:15:19',
    worker: 'Worker 1',
    message: 'a finalizat cartografierea endpoint-urilor OAuth2',
    target: 'auth.corp.internal',
    detail: '6 rute adăugate în harta de acoperire. Nicio redirecționare deschisă identificată până acum.',
    severity: 'ai',
    targetRoute: 'agents',
    actionLabel: 'Inspectează agenți',
  },
  {
    id: 'evt-104',
    timestamp: '02:14:55',
    worker: 'Sandbox Guard',
    message: 'a blocat o cerere către un domeniu Out-of-Scope',
    target: 'assets-legacy.ext',
    detail: 'Regula CIDR allowlist a oprit conexiunea înainte de ieșirea din containerul izolat.',
    severity: 'blocked',
    targetRoute: 'scope',
    actionLabel: 'Reguli Scope',
  },
  {
    id: 'evt-105',
    timestamp: '02:14:11',
    worker: 'Recording Proxy',
    message: 'a arhivat 128 schimburi HTTP/HTTPS noi',
    target: '127.0.0.1:8088',
    detail: 'Corpul răspunsurilor a fost indexat și asociat automat cu sesiunea activă de audit.',
    severity: 'scope',
    targetRoute: 'proxy',
    actionLabel: 'Trafic Proxy',
  },
  {
    id: 'evt-106',
    timestamp: '02:13:40',
    worker: 'Worker 3',
    message: 'rulează fuzzing controlat pe căutarea catalogului',
    target: 'GET /v2/search?q=...',
    detail: 'Rata de cereri este limitată la 8 req/sec conform profilului sandbox curent.',
    severity: 'ai',
    targetRoute: 'agents',
    actionLabel: 'Inspectează agenți',
  },
];
