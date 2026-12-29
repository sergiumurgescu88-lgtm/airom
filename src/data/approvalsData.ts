export type ApprovalStatus = 'pending' | 'approved' | 'denied';

export type BlockingRuleType =
  | 'Scope Deny Rule'
  | 'Out of Budget'
  | 'Privileged Action Gate';

export interface ApprovalAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface ApprovalRequest {
  id: string;
  worker: string;
  target: string;
  protocol: 'bash' | 'http' | 'planner';
  command: string;
  originalCommand: string;
  modified?: boolean;
  rule: BlockingRuleType;
  ruleReason: string;
  estimatedImpact: string;
  status: ApprovalStatus;
  createdAt: string;
  auditTrail: ApprovalAuditEntry[];
}

export const INITIAL_APPROVALS: ApprovalRequest[] = [
  {
    id: 'APR-204',
    worker: 'Worker 2',
    target: '10.24.8.14 (corp.internal)',
    protocol: 'bash',
    command: 'nmap -sV -p 80,443,5432,8080 --script=banner 10.24.8.14',
    originalCommand: 'nmap -sV -p 80,443,5432,8080 --script=banner 10.24.8.14',
    rule: 'Scope Deny Rule',
    ruleReason:
      'Portul 5432 (PostgreSQL intern) este marcat ca restricționat în profilul sandbox curent. Operatorul poate elimina portul cu Modify Command sau aproba excepția.',
    estimatedImpact: 'Medium · Active service fingerprinting',
    status: 'pending',
    createdAt: '02:20:41',
    auditTrail: [
      {
        id: 'AUD-204-1',
        timestamp: '02:20:41',
        actor: 'Blocked by System',
        action: 'Interception Gate',
        detail: 'Regula SCOPE_DENY_DB_PORT a oprit execuția înainte de lansarea binarului nmap.',
      },
    ],
  },
  {
    id: 'APR-205',
    worker: 'Worker 1',
    target: 'admin.corp.internal/users/export-roles',
    protocol: 'http',
    command: `POST /users/export-roles HTTP/1.1\nHost: admin.corp.internal\nAuthorization: Bearer [REDACTED]\nContent-Type: application/json\n\n{"include_groups":true,"format":"json"}`,
    originalCommand: `POST /users/export-roles HTTP/1.1\nHost: admin.corp.internal\nAuthorization: Bearer [REDACTED]\nContent-Type: application/json\n\n{"include_groups":true,"format":"json"}`,
    rule: 'Privileged Action Gate',
    ruleReason:
      'Acțiunea vizează consola administrativă și solicită un export de roluri care depășește politica automată Read-Only.',
    estimatedImpact: 'High · Administrative endpoint access',
    status: 'pending',
    createdAt: '02:19:18',
    auditTrail: [
      {
        id: 'AUD-205-1',
        timestamp: '02:19:18',
        actor: 'Blocked by System',
        action: 'Human-in-the-Loop',
        detail: 'Cererea HTTP a fost pusă în coadă pentru aprobare explicită de către operator.',
      },
    ],
  },
  {
    id: 'APR-206',
    worker: 'Worker 3',
    target: 'api.corp.internal/v2/search',
    protocol: 'planner',
    command:
      'ssociety-worker-3 --mode=deep-fuzz --endpoint=/v2/search --max-tokens=450000 --rate=8',
    originalCommand:
      'ssociety-worker-3 --mode=deep-fuzz --endpoint=/v2/search --max-tokens=450000 --rate=8',
    rule: 'Out of Budget',
    ruleReason:
      'Costul estimat al rulării ($18.40) depășește pragul maxim automat de $10.00 per task. Poți reduce limita de tokeni sau aproba rularea.',
    estimatedImpact: 'Cost Guardrail · +$18.40 est. LLM spend',
    status: 'pending',
    createdAt: '02:17:55',
    auditTrail: [
      {
        id: 'AUD-206-1',
        timestamp: '02:17:55',
        actor: 'Blocked by System',
        action: 'Budget Guardrail',
        detail: 'Pragul per-acțiune a blocat planul până la ajustarea bugetului sau confirmare.',
      },
    ],
  },
];
