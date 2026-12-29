export type ScopeState = 'in-scope' | 'out-of-scope';

export type AssetLayer = 'Company' | 'Root Domain' | 'Subdomain' | 'Endpoint';
export type ExplorationLayer = 'Goal' | 'Intent' | 'Fact' | 'Finding';

/**
 * Structură compatibilă React Flow (@xyflow/react).
 * La integrarea bibliotecii, pasează `nodes` și `edges` direct către `<ReactFlow />`.
 */
export interface GraphNodeData {
  label: string;
  layer: AssetLayer | ExplorationLayer;
  scope: ScopeState;
  subtitle: string;
  details: string;
  linkedTaskId?: string;
}

export interface GraphNodeRecord {
  id: string;
  type: 'assetNode' | 'explorationNode';
  position: { x: number; y: number };
  data: GraphNodeData;
}

export interface GraphEdgeRecord {
  id: string;
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
}

export interface AnchorLink {
  id: string;
  explorationNodeId: string;
  assetNodeId: string;
  relation: string;
  scope: ScopeState;
}

export const ASSET_LAYERS: AssetLayer[] = ['Company', 'Root Domain', 'Subdomain', 'Endpoint'];
export const EXPLORATION_LAYERS: ExplorationLayer[] = ['Goal', 'Intent', 'Fact', 'Finding'];

// 1. ASSET GRAPH: Company -> Root Domain -> Subdomain -> Endpoint
export const ASSET_GRAPH_NODES: GraphNodeRecord[] = [
  {
    id: 'co-fincore',
    type: 'assetNode',
    position: { x: 90, y: 210 },
    data: {
      label: 'FinCore Payments',
      layer: 'Company',
      scope: 'in-scope',
      subtitle: 'Organizație autorizată',
      details: 'Mandat activ de penetrare autonomă pentru infrastructura internă și API-urile de comenzi.',
    },
  },
  {
    id: 'dom-corp',
    type: 'assetNode',
    position: { x: 300, y: 155 },
    data: {
      label: 'corp.internal',
      layer: 'Root Domain',
      scope: 'in-scope',
      subtitle: 'CIDR 10.24.0.0/16',
      details: 'Domeniul rădăcină principal inclus în allowlist-ul sandbox-ului SSociety.',
    },
  },
  {
    id: 'dom-legacy',
    type: 'assetNode',
    position: { x: 300, y: 315 },
    data: {
      label: 'legacy-partner.ext',
      layer: 'Root Domain',
      scope: 'out-of-scope',
      subtitle: 'Domeniu extern terț',
      details: 'Exclus explicit din angajament. Orice trafic outbound este blocat de egress guard.',
    },
  },
  {
    id: 'sub-api',
    type: 'assetNode',
    position: { x: 525, y: 95 },
    data: {
      label: 'api.corp.internal',
      layer: 'Subdomain',
      scope: 'in-scope',
      subtitle: 'API Gateway · TLS 1.3',
      details: 'Subdomeniu principal care expune rutele REST /v2/orders și /v2/search.',
      linkedTaskId: 'TASK-042',
    },
  },
  {
    id: 'sub-auth',
    type: 'assetNode',
    position: { x: 525, y: 210 },
    data: {
      label: 'auth.corp.internal',
      layer: 'Subdomain',
      scope: 'in-scope',
      subtitle: 'Identity Provider',
      details: 'Server OAuth2/OIDC cu PKCE S256 pentru aplicațiile web interne.',
      linkedTaskId: 'TASK-041',
    },
  },
  {
    id: 'sub-assets',
    type: 'assetNode',
    position: { x: 525, y: 325 },
    data: {
      label: 'assets-legacy.ext',
      layer: 'Subdomain',
      scope: 'out-of-scope',
      subtitle: 'CDN terț · Blocat',
      details: 'Identificat în referințe HTML/OAuth, dar oprit automat de regula de izolare.',
    },
  },
  {
    id: 'ep-orders',
    type: 'assetNode',
    position: { x: 755, y: 65 },
    data: {
      label: 'GET /v2/orders',
      layer: 'Endpoint',
      scope: 'in-scope',
      subtitle: 'REST · Param: filter',
      details: 'Suspectat de injecție SQL boolean/timing pe parametrul filter; monitorizat prin Recording Proxy.',
      linkedTaskId: 'TASK-042',
    },
  },
  {
    id: 'ep-search',
    type: 'assetNode',
    position: { x: 755, y: 150 },
    data: {
      label: 'GET /v2/search',
      layer: 'Endpoint',
      scope: 'in-scope',
      subtitle: 'REST · Param: q',
      details: 'Sub fuzzing controlat la rata maximă de 8 req/sec.',
    },
  },
  {
    id: 'ep-oauth',
    type: 'assetNode',
    position: { x: 755, y: 235 },
    data: {
      label: '/oauth/authorize',
      layer: 'Endpoint',
      scope: 'in-scope',
      subtitle: 'OAuth2 · redirect_uri',
      details: 'Allowlist strict verificat împotriva atacurilor open-redirect.',
      linkedTaskId: 'TASK-041',
    },
  },
  {
    id: 'ep-legacy-export',
    type: 'assetNode',
    position: { x: 755, y: 325 },
    data: {
      label: '/legacy/export',
      layer: 'Endpoint',
      scope: 'out-of-scope',
      subtitle: 'Interzis · Egress block',
      details: 'Endpoint în afara mandatului de testare. Nicio probă activă trimisă.',
    },
  },
];

export const ASSET_GRAPH_EDGES: GraphEdgeRecord[] = [
  { id: 'ae-1', source: 'co-fincore', target: 'dom-corp' },
  { id: 'ae-2', source: 'co-fincore', target: 'dom-legacy' },
  { id: 'ae-3', source: 'dom-corp', target: 'sub-api' },
  { id: 'ae-4', source: 'dom-corp', target: 'sub-auth' },
  { id: 'ae-5', source: 'dom-legacy', target: 'sub-assets' },
  { id: 'ae-6', source: 'sub-api', target: 'ep-orders' },
  { id: 'ae-7', source: 'sub-api', target: 'ep-search' },
  { id: 'ae-8', source: 'sub-auth', target: 'ep-oauth' },
  { id: 'ae-9', source: 'sub-assets', target: 'ep-legacy-export' },
];

// 2. EXPLORATION GRAPH: Goal -> Intent -> Fact -> Finding
export const EXPLORATION_GRAPH_NODES: GraphNodeRecord[] = [
  {
    id: 'goal-api',
    type: 'explorationNode',
    position: { x: 90, y: 155 },
    data: {
      label: 'G-01: Audit API',
      layer: 'Goal',
      scope: 'in-scope',
      subtitle: 'Injection & Auth checks',
      details: 'Obiectiv principal generat de Planner pentru validarea suprafeței API interne.',
    },
  },
  {
    id: 'goal-egress',
    type: 'explorationNode',
    position: { x: 90, y: 300 },
    data: {
      label: 'G-02: Izolare Terți',
      layer: 'Goal',
      scope: 'out-of-scope',
      subtitle: 'Limită scope extern',
      details: 'Orice dependență spre domenii externe trebuie izolată fără trimiterea payload-urilor.',
    },
  },
  {
    id: 'int-sqli',
    type: 'explorationNode',
    position: { x: 305, y: 95 },
    data: {
      label: 'I-01: Probing SQLi',
      layer: 'Intent',
      scope: 'in-scope',
      subtitle: 'Boolean & timing probes',
      details: 'Compară răspunsul de referință față de expresii condiționale pe parametrul filter.',
      linkedTaskId: 'TASK-042',
    },
  },
  {
    id: 'int-oauth',
    type: 'explorationNode',
    position: { x: 305, y: 205 },
    data: {
      label: 'I-02: Check OAuth',
      layer: 'Intent',
      scope: 'in-scope',
      subtitle: 'redirect_uri allowlist',
      details: 'Verifică respingerea adreselor de redirect neautorizate pe endpoint-ul /oauth/authorize.',
      linkedTaskId: 'TASK-041',
    },
  },
  {
    id: 'int-cdn',
    type: 'explorationNode',
    position: { x: 305, y: 310 },
    data: {
      label: 'I-03: Probe CDN',
      layer: 'Intent',
      scope: 'out-of-scope',
      subtitle: 'Oprit automat',
      details: 'Tentativa de scanare pasivă spre assets-legacy.ext a fost respinsă de Sandbox Policy.',
    },
  },
  {
    id: 'fact-delay',
    type: 'explorationNode',
    position: { x: 530, y: 95 },
    data: {
      label: 'F-01: Delay 4.8s',
      layer: 'Fact',
      scope: 'in-scope',
      subtitle: 'Parser warning "--"',
      details: 'Recording Proxy a capturat o întârziere repetabilă de 4812ms și mesaj parser în JSON.',
      linkedTaskId: 'TASK-042',
    },
  },
  {
    id: 'fact-oauth',
    type: 'explorationNode',
    position: { x: 530, y: 205 },
    data: {
      label: 'F-02: HTTP 400 strict',
      layer: 'Fact',
      scope: 'in-scope',
      subtitle: 'PKCE S256 confirmat',
      details: 'Endpoint-ul OAuth2 a blocat orice redirect extern neînregistrat pentru clientul web-portal.',
      linkedTaskId: 'TASK-041',
    },
  },
  {
    id: 'fact-block',
    type: 'explorationNode',
    position: { x: 530, y: 310 },
    data: {
      label: 'F-03: Egress Blocked',
      layer: 'Fact',
      scope: 'out-of-scope',
      subtitle: 'Zero pachete trimise',
      details: 'Regula CIDR allowlist a oprit accesul către domeniul terț înainte de rezoluția DNS.',
    },
  },
  {
    id: 'find-sqli',
    type: 'explorationNode',
    position: { x: 755, y: 95 },
    data: {
      label: 'V-01: SQL Injection',
      layer: 'Finding',
      scope: 'in-scope',
      subtitle: 'Severity: Critical',
      details: 'Vulnerabilitate confirmată cu dovadă Read-Only în TASK-042. Necesită parameterized queries.',
      linkedTaskId: 'TASK-042',
    },
  },
  {
    id: 'find-hardened',
    type: 'explorationNode',
    position: { x: 755, y: 205 },
    data: {
      label: 'V-02: OAuth Validat',
      layer: 'Finding',
      scope: 'in-scope',
      subtitle: 'Postură: Conform',
      details: 'Controalele de redirecționare și PKCE sunt aplicate corect pe auth.corp.internal.',
      linkedTaskId: 'TASK-041',
    },
  },
  {
    id: 'find-boundary',
    type: 'explorationNode',
    position: { x: 755, y: 310 },
    data: {
      label: 'B-01: Out-of-Scope',
      layer: 'Finding',
      scope: 'out-of-scope',
      subtitle: 'Graniță respectată',
      details: 'Domeniul extern nu a fost interogat. Audit logged în Sandbox Policy.',
    },
  },
];

export const EXPLORATION_GRAPH_EDGES: GraphEdgeRecord[] = [
  { id: 'ee-1', source: 'goal-api', target: 'int-sqli' },
  { id: 'ee-2', source: 'goal-api', target: 'int-oauth' },
  { id: 'ee-3', source: 'goal-egress', target: 'int-cdn' },
  { id: 'ee-4', source: 'int-sqli', target: 'fact-delay', animated: true },
  { id: 'ee-5', source: 'int-oauth', target: 'fact-oauth' },
  { id: 'ee-6', source: 'int-cdn', target: 'fact-block' },
  { id: 'ee-7', source: 'fact-delay', target: 'find-sqli' },
  { id: 'ee-8', source: 'fact-oauth', target: 'find-hardened' },
  { id: 'ee-9', source: 'fact-block', target: 'find-boundary' },
];

// 3. ANCHORS: linii punctate cauzale între Exploration Graph <-> Asset Graph
export const ANCHOR_LINKS: AnchorLink[] = [
  {
    id: 'anc-1',
    explorationNodeId: 'goal-api',
    assetNodeId: 'sub-api',
    relation: 'vizează',
    scope: 'in-scope',
  },
  {
    id: 'anc-2',
    explorationNodeId: 'int-sqli',
    assetNodeId: 'ep-orders',
    relation: 'testează',
    scope: 'in-scope',
  },
  {
    id: 'anc-3',
    explorationNodeId: 'fact-delay',
    assetNodeId: 'ep-orders',
    relation: 'dovadă pe',
    scope: 'in-scope',
  },
  {
    id: 'anc-4',
    explorationNodeId: 'find-sqli',
    assetNodeId: 'ep-orders',
    relation: 'afectează',
    scope: 'in-scope',
  },
  {
    id: 'anc-5',
    explorationNodeId: 'int-oauth',
    assetNodeId: 'ep-oauth',
    relation: 'validează',
    scope: 'in-scope',
  },
  {
    id: 'anc-6',
    explorationNodeId: 'find-hardened',
    assetNodeId: 'sub-auth',
    relation: 'confirmă',
    scope: 'in-scope',
  },
  {
    id: 'anc-7',
    explorationNodeId: 'int-cdn',
    assetNodeId: 'sub-assets',
    relation: 'blocat la',
    scope: 'out-of-scope',
  },
  {
    id: 'anc-8',
    explorationNodeId: 'find-boundary',
    assetNodeId: 'ep-legacy-export',
    relation: 'protejează',
    scope: 'out-of-scope',
  },
];
