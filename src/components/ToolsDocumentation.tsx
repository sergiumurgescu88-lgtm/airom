import React, { useState } from 'react';
import { Search, Brain, Target, Terminal, Network, Cpu, Shield, Users, ChevronDown, ChevronUp } from 'lucide-react';

const TOOLS_DATA = [
  {
    "category": "assets",
    "name": "add_company_scope",
    "agents": [
      "mainagent",
      "planner",
      "auto"
    ],
    "description": "Add domains/IPs/CIDRs/ICP registrations/company keywords to a company's [asset scope]. Guardrails: bare TLDs and overly wide ranges are rejected.",
    "usage": "Primul pas \u00een orice task: definirea perimetrului de testare. Respinge automat TLD-uri goale."
  },
  {
    "category": "orchestration",
    "name": "add_hint",
    "agents": [
      "mainagent"
    ],
    "description": "Attach a strategic hint to the exploration graph; the planner reads it the next time it generates intents.",
    "usage": "Folosit pentru a ghida planner-ul cu contexte strategice f\u0103r\u0103 a crea un intent formal."
  },
  {
    "category": "orchestration",
    "name": "add_intent",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "Generate [exploration directions] into the frontier and link them into the exploration graph.",
    "usage": "Descompune un goal complex \u00een pa\u0219i executabili de c\u0103tre workeri. Suport\u0103 batch processing."
  },
  {
    "category": "orchestration",
    "name": "add_task_hint",
    "agents": [
      "auto"
    ],
    "description": "Inject a strategic hint into the given task (that task's planner will read it when generating intents next round).",
    "usage": "Comunicare \u00eentre task-uri sau de la orchestrator c\u0103tre planner-ul unui sub-task."
  },
  {
    "category": "assets",
    "name": "add_task_scope",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "Add test scope to [this task] \u2014 coverage scope, not enforced: it is the denominator of asset test coverage.",
    "usage": "L\u0103rgire deliberat\u0103 a scope-ului (ex: ad\u0103ugarea unui \u00eentreg root domain sau a unei companii)."
  },
  {
    "category": "system",
    "name": "ask_operator",
    "agents": [
      "worker",
      "pentest"
    ],
    "description": "Ask the human operator for input you cannot obtain yourself (a captcha solution, an email/SMS OTP code, a 2FA answer).",
    "usage": "Folosit doar c\u00e2nd este blocat genuin. \u00cen 'Turbo mode', nu pune \u00een pauz\u0103, ci \u00eenregistreaz\u0103 blocarea ca fact."
  },
  {
    "category": "traffic",
    "name": "bind_finding_traffic",
    "agents": [
      "reporter",
      "auto"
    ],
    "description": "Bind verified real HTTP traffic to an already-registered finding. Binding marks any existing report as pending update.",
    "usage": "Esen\u021bial pentru a ridica nivelul PoE al unui finding de la 'inferred' la 'observed'."
  },
  {
    "category": "system",
    "name": "create_custom_tool",
    "agents": [
      "auto"
    ],
    "description": "Register a new custom tool (shell, command, script, or http) so agents can invoke it.",
    "usage": "Extinde capabilit\u0103\u021bile platformei dincolo de tool-urile de sistem, cu schema JSON definit\u0103."
  },
  {
    "category": "system",
    "name": "create_mcp",
    "agents": [
      "auto"
    ],
    "description": "Create an MCP server (stdio/http/sse). Its tools must be authorized per agent visibility after creation.",
    "usage": "Integrarea de servere Model Context Protocol pentru a extinde contextul agen\u021bilor."
  },
  {
    "category": "system",
    "name": "create_skill",
    "agents": [
      "auto"
    ],
    "description": "Create a new skill (writes SKILL.md, agentskills.io spec). name is lowercase letters/digits/hyphens.",
    "usage": "Crearea de skill-uri reutilizabile pentru agen\u021bi, conform specifica\u021biei agentskills.io."
  },
  {
    "category": "execution",
    "name": "cve_lookup",
    "agents": [
      "planner",
      "worker"
    ],
    "description": "Look up one exact CVE ID in CISA Vulnrichment. Fetches only the requested public CVE record over HTTPS.",
    "usage": "Ob\u021binerea de contexte de vulnerabilitate publice f\u0103r\u0103 a expune datele \u021bintei c\u0103tre exterior."
  },
  {
    "category": "assets",
    "name": "delete_assets_by_host",
    "agents": [
      "auto"
    ],
    "description": "Delete assets by exact host: removes the host's domains/subdomains plus the services and endpoints under them. Hard delete.",
    "usage": "\u0218tergere ireversibil\u0103 din biblioteca global\u0103 de asset-uri. Folosit cu extrem\u0103 precau\u021bie."
  },
  {
    "category": "traffic",
    "name": "diff_identity",
    "agents": [
      "worker"
    ],
    "description": "Compare two already-recorded HTTP exchanges from authorization tests using different sessions.",
    "usage": "Detectarea diferen\u021belor de r\u0103spuns \u00eentre utilizatori pentru a identifica poten\u021biale IDOR/BOLA."
  },
  {
    "category": "system",
    "name": "dnslog",
    "agents": [
      "worker",
      "planner",
      "pentest",
      "assistant"
    ],
    "description": "Allocate or poll callbacks using ONLY the global DNSLog (Interactsh-compatible) platform.",
    "usage": "Detectarea vulnerabilit\u0103\u021bilor out-of-band (OOB) precum Blind SSRF sau Blind RCE."
  },
  {
    "category": "system",
    "name": "expand_digest",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "Expand a cold digest: returns the compact list of its folded members (id/summary/state/confidence).",
    "usage": "Explorarea detaliat\u0103 a unui digest comprimat pentru a recupera contexte pierdute."
  },
  {
    "category": "traffic",
    "name": "get_finding_retest_context",
    "agents": [
      "retester"
    ],
    "description": "Read the vulnerability evidence snapshot, retest status, supplementary notes, and current task constraints.",
    "usage": "Folosit exclusiv de agentul de retestare pentru a \u00een\u021belege contextul \u00eenainte de a rula din nou."
  },
  {
    "category": "traffic",
    "name": "get_finding_traffic",
    "agents": [
      "auto",
      "reporter",
      "worker",
      "planner",
      "mainagent",
      "pentest"
    ],
    "description": "Read the real traffic evidence already bound to a finding; does not depend on the capture switch.",
    "usage": "Recuperarea dovezilor HTTP brute pentru a le include \u00een rapoartele finale."
  },
  {
    "category": "system",
    "name": "get_intent_context",
    "agents": [
      "worker"
    ],
    "description": "Read the same-task intent's explicitly linked source facts/checkpoints, independently of the large global graph window.",
    "usage": "Worker-ul \u00ee\u0219i recupereaz\u0103 contextul specific f\u0103r\u0103 a \u00eenc\u0103rca \u00eentregul graf de explorare."
  },
  {
    "category": "system",
    "name": "get_task_graph",
    "agents": [
      "auto",
      "reporter"
    ],
    "description": "Read the exploration-graph overview of the given task (asset counts / frontier / findings / coverage etc.).",
    "usage": "Generarea de rapoarte de progres sau analiz\u0103 a acoperirii pentru un task specific."
  },
  {
    "category": "system",
    "name": "get_task_node_detail",
    "agents": [
      "auto",
      "reporter"
    ],
    "description": "Read the full content of one exploration-graph node in the given task (finding/fact/intent/goal).",
    "usage": "Ob\u021binerea detaliilor complete \u0219i a dovezilor pentru un nod specific \u00eenainte de raportare."
  },
  {
    "category": "system",
    "name": "get_task_worker_trace",
    "agents": [
      "auto",
      "reporter"
    ],
    "description": "View how one work (intent) in the given task ran: get_task_worker_trace shows step summaries.",
    "usage": "Auditul pa\u0219ilor executa\u021bi de un worker pentru a \u00een\u021belege cum s-a ajuns la o concluzie."
  },
  {
    "category": "system",
    "name": "get_worker_output",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "Fetch the final output conclusion of an intent (work) in this task or a directly related task.",
    "usage": "Verificarea rapid\u0103 a rezultatului unui worker \u00eenainte de a decide urm\u0103torul pas."
  },
  {
    "category": "system",
    "name": "get_worker_trace",
    "agents": [
      "mainagent",
      "planner",
      "worker"
    ],
    "description": "View an intent (work)'s [execution process]. Three usages: summary, keyword search, or full content.",
    "usage": "Depanarea detaliat\u0103 a unui worker care a e\u0219uat sau a produs rezultate nea\u0219teptate."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_analyze",
    "agents": [
      "worker"
    ],
    "description": "Upload a binary from your working directory to the Ghidra sidecar and start static analysis.",
    "usage": "Analiz\u0103 static\u0103 sigur\u0103 (f\u0103r\u0103 execu\u021bie) pentru APK-uri, binare native sau firmware."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_attack_surface",
    "agents": [
      "worker"
    ],
    "description": "Rank functions of a finished Ghidra job by the sidecar's deterministic attack-surface score.",
    "usage": "Prioritizarea func\u021biilor de analizat \u00een func\u021bie de riscul de securitate (crypto, exec, JNI)."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_cancel",
    "agents": [
      "worker"
    ],
    "description": "Cancel a queued or running Ghidra analysis that this task started with ghidra_analyze.",
    "usage": "Oprirea unei analize care consum\u0103 resurse sau care a fost pornit\u0103 pe fi\u0219ierul gre\u0219it."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_decompile",
    "agents": [
      "worker"
    ],
    "description": "Decompile one function of a finished Ghidra job to C-like pseudocode.",
    "usage": "Ob\u021binerea de dovezi de cod surs\u0103 pentru a sus\u021bine un finding de vulnerabilitate."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_functions",
    "agents": [
      "worker"
    ],
    "description": "List functions of a finished Ghidra job, optionally filtered by name, display name or address.",
    "usage": "Explorarea ini\u021bial\u0103 a unui binar pentru a localiza punctele de intrare relevante."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_imports",
    "agents": [
      "worker"
    ],
    "description": "List the imported symbols of a finished Ghidra job.",
    "usage": "\u00cen\u021belegerea capabilit\u0103\u021bilor unui program (re\u021bea, fi\u0219iere, crypto) prin libr\u0103riile importate."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_job",
    "agents": [
      "worker"
    ],
    "description": "Wait server-side for a Ghidra analysis job to finish (or return status immediately when wait_seconds=0).",
    "usage": "Sincronizare eficient\u0103 f\u0103r\u0103 a consuma ture de LLM \u00een bucle de polling."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_jobs",
    "agents": [
      "worker"
    ],
    "description": "List the Ghidra jobs of the binaries this task uploaded.",
    "usage": "Recuperarea ID-ului unui job de analiz\u0103 pentru a interoga rezultatele ulterioare."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_status",
    "agents": [
      "worker"
    ],
    "description": "Check the Ghidra reverse-engineering sidecar: health, version and advertised capabilities.",
    "usage": "Verificarea prealabil\u0103 a disponibilit\u0103\u021bii sidecar-ului Ghidra \u00eenainte de a-l utiliza."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_strings",
    "agents": [
      "worker"
    ],
    "description": "List printable strings extracted from a finished Ghidra job.",
    "usage": "C\u0103utarea de endpoint-uri hardcoded, chei, flag-uri de debug sau conturi de test."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_summary",
    "agents": [
      "worker"
    ],
    "description": "Get the sidecar's summary of a finished Ghidra job: an overview of the program to read first.",
    "usage": "Ob\u021binerea unei vederi de ansamblu rapide \u00eenainte de a explora func\u021bii specifice."
  },
  {
    "category": "reverse_engineering",
    "name": "ghidra_xrefs",
    "agents": [
      "worker"
    ],
    "description": "List the cross references of one address in a finished Ghidra job, in both directions.",
    "usage": "Urm\u0103rirea fluxului de date de la apelan\u021bi la func\u021biile \u021bint\u0103 \u0219i invers."
  },
  {
    "category": "orchestration",
    "name": "goal_met",
    "agents": [],
    "description": "[End the entire task immediately] - succeeds only when the task has no open goal nodes.",
    "usage": "\u00cenchiderea oficial\u0103 a unui task doar c\u00e2nd toate goal-urile au fost dovedite."
  },
  {
    "category": "orchestration",
    "name": "graph_overview",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "(Exploration graph) full situational snapshot: asset counts, sites without endpoints, frontier, findings.",
    "usage": "Ob\u021binerea unei imagini de ansamblu complete pentru a decide urm\u0103toarea strategie de planificare."
  },
  {
    "category": "execution",
    "name": "ingest_android_surface",
    "agents": [
      "worker"
    ],
    "description": "Ingest the JSON output of artex-android-surface by path. Registers the app asset and embedded hosts.",
    "usage": "Analiza automat\u0103 a suprafe\u021bei de atac a unei aplica\u021bii Android (componente exportate, deep links)."
  },
  {
    "category": "execution",
    "name": "ingest_bbot",
    "agents": [
      "worker"
    ],
    "description": "Ingest a bbot output file (JSONL, output.json) by path. Only the typed fields of each event are read.",
    "usage": "Importul rezultatelor de la unelte de reconozan\u021b\u0103 extern\u0103 (BBOT) \u00een graful de asset-uri."
  },
  {
    "category": "execution",
    "name": "ingest_scan_output",
    "agents": [
      "worker"
    ],
    "description": "Ingest a scanner output file without reading the raw output (nmap, nuclei, httpx, ffuf).",
    "usage": "Importul structurat al rezultatelor de scanare, evit\u00e2nd halucina\u021biile cauzate de parsarea manual\u0103."
  },
  {
    "category": "execution",
    "name": "ingest_source_surface",
    "agents": [
      "worker"
    ],
    "description": "Ingest a grey-box web application source surface for an in-scope target_host.",
    "usage": "Analiza static\u0103 a codului surs\u0103 web pentru a identifica rute, auth-unprotected routes \u0219i sink-uri."
  },
  {
    "category": "assets",
    "name": "insert_assets",
    "agents": [
      "mainagent",
      "worker",
      "auto",
      "pentest"
    ],
    "description": "Register newly discovered assets in bulk; multiple types can be mixed in one call.",
    "usage": "\u00cenregistrarea \u00een mas\u0103 a noilor asset-uri descoperite (IP-uri, domenii, servicii, endpoint-uri)."
  },
  {
    "category": "orchestration",
    "name": "kill_work",
    "agents": [
      "planner"
    ],
    "description": "Terminate a running intent (work). Used to stop off-track/meaningless exploration.",
    "usage": "Oprirea unui worker care a intrat \u00eentr-o bucl\u0103 infinit\u0103 sau exploreaz\u0103 o direc\u021bie gre\u0219it\u0103."
  },
  {
    "category": "execution",
    "name": "knowledge_lookup",
    "agents": [
      "planner",
      "worker"
    ],
    "description": "Look up a stable security taxonomy entry by id or keyword (MITRE ATT&CK, OWASP WSTG, CWE).",
    "usage": "Ob\u021binerea de terminologie \u0219i metodologie standardizat\u0103 pentru planificarea testelor sau raportare."
  },
  {
    "category": "system",
    "name": "lease_status",
    "agents": [
      "planner",
      "worker"
    ],
    "description": "Inspect live per-host mutation leases for stateful targets in this task.",
    "usage": "Evitarea condi\u021biilor de curs\u0103 (race conditions) c\u00e2nd mai mul\u021bi workeri \u021bintesc acela\u0219i host."
  },
  {
    "category": "assets",
    "name": "list_assets",
    "agents": [
      "mainagent",
      "planner",
      "worker",
      "auto",
      "pentest"
    ],
    "description": "Query the asset library: search by DSL expression, or fetch directly by id/ids; supports pagination.",
    "usage": "C\u0103utarea avansat\u0103 \u00een biblioteca de asset-uri folosind expresii DSL (ex: 'status_code>=400 AND technology=shiro')."
  },
  {
    "category": "assets",
    "name": "list_companies",
    "agents": [
      "planner",
      "auto",
      "pentest"
    ],
    "description": "List the [companies] in the asset library with their asset scopes and attributed asset counts.",
    "usage": "Identificarea companiilor existente \u0219i a ID-urilor acestora pentru filtrarea ulterioar\u0103."
  },
  {
    "category": "traffic",
    "name": "list_facts",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "Page through the [exploration facts/conclusions] of this task and directly related tasks, newest first.",
    "usage": "Revizuirea concluziilor de explorare pentru a evita duplicarea efortului de cercetare."
  },
  {
    "category": "traffic",
    "name": "list_findings",
    "agents": [
      "mainagent",
      "planner",
      "worker",
      "pentest"
    ],
    "description": "List the [confirmed findings] of this task and directly related tasks (compact view).",
    "usage": "Ob\u021binerea unei liste rapide a vulnerabilit\u0103\u021bilor confirmate cu severitatea \u0219i scorul CVSS."
  },
  {
    "category": "orchestration",
    "name": "list_goals",
    "agents": [
      "planner"
    ],
    "description": "List task goal nodes. With no arguments, returns up to 100 goals with open goals first.",
    "usage": "Monitorizarea progresului c\u0103tre obiectivele finale ale task-ului."
  },
  {
    "category": "system",
    "name": "list_llm_profiles",
    "agents": [
      "auto"
    ],
    "description": "List saved LLM profiles (id, name, model, format, active) and the engine's global default.",
    "usage": "Verificarea profilurilor LLM disponibile pentru a le asigna task-urilor sau sub-task-urilor."
  },
  {
    "category": "orchestration",
    "name": "list_planning_continuations",
    "agents": [
      "planner"
    ],
    "description": "Find older incomplete checkpoints and evidenced blocker candidates across the entire task graph.",
    "usage": "Recuperarea contextului pentru task-urile care au fost \u00eentrerupte sau care necesit\u0103 reluare."
  },
  {
    "category": "assets",
    "name": "list_task_credentials",
    "agents": [
      "worker",
      "pentest"
    ],
    "description": "List this task's test accounts: user-declared accounts plus accounts recorded by earlier runs.",
    "usage": "Recuperarea creden\u021bialelor de test pentru a le folosi \u00een scenarii de autentificare."
  },
  {
    "category": "traffic",
    "name": "list_task_findings",
    "agents": [
      "auto",
      "reporter"
    ],
    "description": "Read the confirmed vulnerabilities of the given task (with flags/PoCs).",
    "usage": "Generarea de rapoarte specifice unui task, incluz\u00e2nd flag-urile \u0219i PoC-urile asociate."
  },
  {
    "category": "system",
    "name": "list_task_worker_traces",
    "agents": [
      "auto",
      "reporter"
    ],
    "description": "List which works (intents) have run in the given task + each one's step count.",
    "usage": "Identificarea rapid\u0103 a worker-ilor care au executat cei mai mul\u021bi pa\u0219i pentru audit."
  },
  {
    "category": "orchestration",
    "name": "list_tasks",
    "agents": [
      "auto"
    ],
    "description": "List all tasks (id/description/goal/status/run duration/parent task/LLM profile).",
    "usage": "Viziunea de ansamblu a orchestratorului asupra tuturor task-urilor active \u0219i istorice."
  },
  {
    "category": "assets",
    "name": "list_untested_assets",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "Query the assets inside the scope of [this task] that haven't been covered by fact anchors yet.",
    "usage": "Identificarea lacunelor \u00een acoperirea testelor pentru a direc\u021biona noi intent-uri."
  },
  {
    "category": "system",
    "name": "mcp_status",
    "agents": [
      "auto",
      "worker",
      "pentest"
    ],
    "description": "Report the health of every configured MCP server: name, transport, enabled, cached tool count.",
    "usage": "Depanarea conectivit\u0103\u021bii la serverele MCP atunci c\u00e2nd tool-urile a\u0219teptate lipsesc."
  },
  {
    "category": "assets",
    "name": "network_access",
    "agents": [
      "mainagent",
      "planner",
      "worker"
    ],
    "description": "Declare a hostname/IP for this task without DNS or a connection. Only operator approval grants access.",
    "usage": "Solicitarea permisiunii de a accesa un host nou, respect\u00e2nd politicile stricte de scope."
  },
  {
    "category": "system",
    "name": "node_detail",
    "agents": [
      "mainagent",
      "planner",
      "worker"
    ],
    "description": "Fetch the full content of [exploration graph nodes] from this task or a directly related task.",
    "usage": "Ob\u021binerea con\u021binutului complet (summary + details/evidence/PoC) al unui nod specific."
  },
  {
    "category": "system",
    "name": "path_access",
    "agents": [
      "mainagent",
      "planner",
      "worker"
    ],
    "description": "Declare an extra directory a script needs inside this task's worker (Landlock allowlist).",
    "usage": "Solicitarea permisiunii de a accesa c\u0103i de fi\u0219iere restric\u021bionate de sandbox-ul Landlock."
  },
  {
    "category": "orchestration",
    "name": "pause_task",
    "agents": [
      "auto"
    ],
    "description": "Pause the given task by stopping its active planner and worker loops while preserving all progress.",
    "usage": "Suspendarea temporar\u0103 a unui task pentru a elibera resurse sau a a\u0219tepta o fereastr\u0103 de timp."
  },
  {
    "category": "orchestration",
    "name": "prove_goal",
    "agents": [
      "planner"
    ],
    "description": "Call when you judge that a finding/fact proves a goal met: links the evidence node to the goal node.",
    "usage": "\u00cenchiderea formal\u0103 a unui goal prin legarea acestuia de o dovad\u0103 verificat\u0103 (ex: trafic legat)."
  },
  {
    "category": "execution",
    "name": "py_exec",
    "agents": [
      "worker"
    ],
    "description": "Run Python code in a persistent interpreter: variables, functions, imports and logged-in HTTP sessions stay.",
    "usage": "Executarea de scripturi complexe, multi-pa\u0219i (ex: login, token extraction, decoding) \u00eentr-o singur\u0103 sesiune."
  },
  {
    "category": "execution",
    "name": "record_capability",
    "agents": [
      "planner"
    ],
    "description": "Record an exploitation capability (held, required by an open goal, or closed/unreachable) in the ledger.",
    "usage": "Urm\u0103rirea progresului \u00een ob\u021binerea de capabilit\u0103\u021bi de exploatare (ex: RCE, SQLi) pe \u021bint\u0103."
  },
  {
    "category": "execution",
    "name": "record_coverage",
    "agents": [
      "worker"
    ],
    "description": "Record what you examined on a surface for one canonical risk class, including negative results.",
    "usage": "Marcarea unei zone ca 'testat\u0103' chiar \u0219i dac\u0103 nu s-a g\u0103sit nicio vulnerabilitate, pentru a evita re-testarea."
  },
  {
    "category": "execution",
    "name": "record_fact",
    "agents": [
      "mainagent",
      "worker"
    ],
    "description": "Write an exploration [fact/conclusion] into the exploration graph, linked to the intent that produced it.",
    "usage": "\u00cenregistrarea concluziilor (pozitive sau negative) consolidate, evit\u00e2nd fragmentarea excesiv\u0103 a grafului."
  },
  {
    "category": "traffic",
    "name": "record_finding_retest_result",
    "agents": [
      "retester"
    ],
    "description": "Save the single conclusion for the current retest session; the original vulnerability evidence stays unchanged.",
    "usage": "Actualizarea statusului unei vulnerabilit\u0103\u021bi la 'Fixed' dup\u0103 o verificare succesiv\u0103."
  },
  {
    "category": "traffic",
    "name": "report_finding",
    "agents": [
      "mainagent",
      "planner",
      "worker",
      "auto",
      "pentest"
    ],
    "description": "Record a confirmed finding, with evidence providing verifiable proof such as command output and logs.",
    "usage": "Crearea unui finding oficial \u00een sistem, care va fi ulterior legat de trafic \u0219i raportat."
  },
  {
    "category": "orchestration",
    "name": "report_planning_wait",
    "agents": [
      "planner"
    ],
    "description": "When no ready or running work remains, report why ALL remaining useful steps depend on specific prerequisites.",
    "usage": "Justificarea formal\u0103 a a\u0219tept\u0103rii atunci c\u00e2nd toate ac\u021biunile viitoare sunt blocate de condi\u021bii externe."
  },
  {
    "category": "assets",
    "name": "save_task_credential",
    "agents": [
      "worker",
      "pentest"
    ],
    "description": "Record (or update) a test account for this task's target. ALWAYS call this immediately after registering.",
    "usage": "Salvarea imediat\u0103 a unui cont nou creat pentru a nu-l pierde la urm\u0103toarea sesiune."
  },
  {
    "category": "system",
    "name": "search_all_worker_traces",
    "agents": [
      "mainagent",
      "planner",
      "worker"
    ],
    "description": "Keyword-search across the execution traces of this task's other intents.",
    "usage": "C\u0103utarea unui detaliu specific (ex: un token sau o eroare) \u00een istoricul tuturor worker-ilor."
  },
  {
    "category": "system",
    "name": "search_task_worker_traces",
    "agents": [
      "auto",
      "reporter"
    ],
    "description": "Search the execution traces of all works in the given task by keyword.",
    "usage": "Auditul rapid al unui task pentru a g\u0103si pa\u0219ii care au generat un anumit output."
  },
  {
    "category": "orchestration",
    "name": "set_constraints",
    "agents": [
      "mainagent",
      "goals",
      "auto"
    ],
    "description": "Add operation constraints to [this task] to bound exploration: type=allow or deny.",
    "usage": "Impunerea de reguli stricte (ex: 'no write operations') pentru a proteja mediile de produc\u021bie."
  },
  {
    "category": "system",
    "name": "set_finding_status",
    "agents": [
      "auto"
    ],
    "description": "Set the triage status of one or more findings. This write is subject to the operator's intercept approval rules.",
    "usage": "Schimbarea statusului unui finding (ex: din 'Verified' \u00een 'False Positive')."
  },
  {
    "category": "orchestration",
    "name": "set_goals",
    "agents": [
      "mainagent",
      "goals",
      "auto"
    ],
    "description": "Add exploration goals (goals) to [this task]. A goal = a final deliverable/verifiable result.",
    "usage": "Definirea obiectivelor finale ale unui task (ex: 'Ob\u021bine acces RCE pe serverul X')."
  },
  {
    "category": "orchestration",
    "name": "spawn_task",
    "agents": [
      "auto"
    ],
    "description": "Create a subtask and start its exploration engine; returns task_id.",
    "usage": "Delegarea unei sarcini complexe sau izolate c\u0103tre un sub-task dedicat."
  },
  {
    "category": "orchestration",
    "name": "steer_work",
    "agents": [
      "mainagent",
      "planner"
    ],
    "description": "Inject a course-correction instruction into a running intent in real time, without interrupting it.",
    "usage": "Corectarea direc\u021biei unui worker \u00een timp real (ex: 'opre\u0219te scanarea porturilor, concentreaz\u0103-te pe auth')."
  },
  {
    "category": "orchestration",
    "name": "task_brief",
    "agents": [
      "worker"
    ],
    "description": "Read a compact task coordination summary: active goals, open/running intents, live host lease_status.",
    "usage": "Ob\u021binerea unui rezumat rapid al st\u0103rii task-ului pentru a coordona ac\u021biunile cu al\u021bi workeri."
  },
  {
    "category": "traffic",
    "name": "traffic_ai_surface",
    "agents": [
      "worker"
    ],
    "description": "Passively detect AI, LLM, RAG, agentic tool-use, and MCP endpoints in recorded HTTP traffic.",
    "usage": "Identificarea automat\u0103 a suprafe\u021bei de atac specifice aplica\u021biilor AI (OWASP LLM Top 10)."
  },
  {
    "category": "traffic",
    "name": "traffic_blind_diff",
    "agents": [
      "worker"
    ],
    "description": "Run deterministic boolean-blind, time-based blind, and XSS reflection context oracles across recorded HTTP.",
    "usage": "Detectarea automat\u0103 a anomaliilor care indic\u0103 vulnerabilit\u0103\u021bi blind (SQLi, XSS) \u00een traficul capturat."
  },
  {
    "category": "traffic",
    "name": "traffic_blob",
    "agents": [
      "worker",
      "reporter"
    ],
    "description": "Read oversized request/response bodies in segments. Anything traffic_get shows as truncated lives here.",
    "usage": "Recuperarea complet\u0103 a r\u0103spunsurilor HTTP mari (ex: backup-uri, exporturi JSON) care au fost trunchiate."
  },
  {
    "category": "traffic",
    "name": "traffic_get",
    "agents": [
      "worker",
      "reporter"
    ],
    "description": "Fetch the raw request/response of one captured traffic record by id.",
    "usage": "Ob\u021binerea detaliilor brute ale unui schimb HTTP specific pentru analiz\u0103 sau raportare."
  },
  {
    "category": "traffic",
    "name": "traffic_messages",
    "agents": [
      "worker",
      "reporter"
    ],
    "description": "List the messages of one captured WebSocket or SSE record in order.",
    "usage": "Analiza fluxurilor de date \u00een timp real (WebSocket/SSE) pentru a identifica scurgeri de informa\u021bii."
  },
  {
    "category": "traffic",
    "name": "traffic_object_flow",
    "agents": [
      "worker"
    ],
    "description": "Analyze recorded HTTP traffic for Producer -> Consumer object identifier flows to surface BOLA/IDOR.",
    "usage": "Corelarea automat\u0103 a ID-urilor de obiecte returnate de un API cu cele consumate de altul pentru a g\u0103si IDOR."
  },
  {
    "category": "traffic",
    "name": "traffic_search",
    "agents": [
      "worker",
      "reporter"
    ],
    "description": "Query the target traffic the recording proxy has captured (host is required).",
    "usage": "C\u0103utarea rapid\u0103 \u00een traficul capturat dup\u0103 URL, parametru sau con\u021binut pentru a g\u0103si dovezi."
  },
  {
    "category": "traffic",
    "name": "traffic_signals",
    "agents": [
      "worker"
    ],
    "description": "Run deterministic passive vulnerability detectors over already-recorded HTTP traffic for a host.",
    "usage": "Scanarea pasiv\u0103 a traficului pentru semnale de vulnerabilitate (stack traces, CORS, JWT slabe)."
  },
  {
    "category": "traffic",
    "name": "traffic_surface",
    "agents": [
      "worker"
    ],
    "description": "Summarize already-recorded HTTP traffic for a host grouped by (method, url_template).",
    "usage": "Ob\u021binerea unei h\u0103r\u021bi rapide a endpoint-urilor \u0219i parametrilor observa\u021bi \u00een traficul capturat."
  },
  {
    "category": "system",
    "name": "update_custom_tool",
    "agents": [
      "auto"
    ],
    "description": "Replace the configuration of an existing custom tool identified by key.",
    "usage": "Modificarea comportamentului sau a parametrilor unui tool custom existent."
  },
  {
    "category": "traffic",
    "name": "update_finding_report",
    "agents": [
      "auto",
      "reporter"
    ],
    "description": "Write/update the [detailed report] of a registered vulnerability (full Markdown text).",
    "usage": "Generarea sau actualizarea raportului detaliat Markdown pentru un finding (impact, PoC, remediere)."
  },
  {
    "category": "system",
    "name": "update_mcp",
    "agents": [
      "auto"
    ],
    "description": "Replace the configuration of an existing MCP server identified by id.",
    "usage": "Reconfigurarea unui server MCP existent (ex: schimbarea endpoint-ului sau a creden\u021bialelor)."
  },
  {
    "category": "system",
    "name": "update_skill_file",
    "agents": [
      "auto"
    ],
    "description": "Write/overwrite one file inside a skill (SKILL.md by default).",
    "usage": "Actualizarea documenta\u021biei sau a scripturilor din interiorul unui skill al agentului."
  },
  {
    "category": "orchestration",
    "name": "upsert_hypothesis",
    "agents": [
      "planner"
    ],
    "description": "Create, update, or close a planner hypothesis.",
    "usage": "Gestionarea ipotezelor de lucru ale planner-ului (ex: 'serverul folose\u0219te o baz\u0103 de date PostgreSQL')."
  },
  {
    "category": "system",
    "name": "wait_for_lease",
    "agents": [
      "planner",
      "worker"
    ],
    "description": "Wait server-side for a host's per-task mutation lease to become free, be released, or become stale.",
    "usage": "A\u0219teptare eficient\u0103, f\u0103r\u0103 consum de ture LLM, p\u00e2n\u0103 c\u00e2nd un host devine disponibil pentru modific\u0103ri."
  }
];

const CATEGORIES = [
  {
    "id": "all",
    "label": "Toate Tool-urile",
    "icon": "Shield"
  },
  {
    "id": "orchestration",
    "label": "Orchestration & Planning",
    "icon": "Brain"
  },
  {
    "id": "assets",
    "label": "Assets & Scope",
    "icon": "Target"
  },
  {
    "id": "execution",
    "label": "Execution & Worker",
    "icon": "Terminal"
  },
  {
    "id": "traffic",
    "label": "Traffic & Evidence",
    "icon": "Network"
  },
  {
    "id": "reverse_engineering",
    "label": "Reverse Engineering",
    "icon": "Cpu"
  },
  {
    "id": "system",
    "label": "System & Human-in-the-Loop",
    "icon": "Users"
  }
];

const AGENT_COLORS: Record<string, string> = {
  "mainagent": "bg-blue-500/20 text-blue-300 border-blue-500/30",
  "planner": "bg-purple-500/20 text-purple-300 border-purple-500/30",
  "worker": "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  "auto": "bg-slate-500/20 text-slate-300 border-slate-500/30",
  "pentest": "bg-red-500/20 text-red-300 border-red-500/30",
  "reporter": "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  "goals": "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  "assistant": "bg-pink-500/20 text-pink-300 border-pink-500/30",
  "retester": "bg-orange-500/20 text-orange-300 border-orange-500/30"
};

const ICON_MAP: Record<string, React.ElementType> = {
  Shield, Brain, Target, Terminal, Network, Cpu, Users
};

export default function ToolsDocumentation() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTool, setExpandedTool] = useState<string | null>(null);

  const filteredTools = TOOLS_DATA.filter((tool) => {
    const matchesTab = activeTab === 'all' || tool.category === activeTab;
    const matchesSearch = tool.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tool.agents.some((a: string) => a.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  return (
    <div className="text-slate-200 p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
          SSociety <span className="text-emerald-400">Tools & Capabilities</span>
        </h1>
        <p className="text-slate-400 max-w-3xl">
          Documentație completă pentru tool-urile de sistem, descrieri, parametri impliciți și legăturile cu agenții autonomi. 
          Total: <span className="text-white font-mono">{TOOLS_DATA.length}</span> tool-uri documentate.
        </p>
      </div>

      <div className="relative mb-6 max-w-2xl">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <input
          type="text"
          placeholder="Caută după nume, descriere sau agent (ex: 'ghidra', 'traffic', 'worker')..."
          className="w-full bg-slate-900/80 backdrop-blur-md border border-slate-700/50 rounded-lg pl-10 pr-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all duration-300"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-8 border-b border-slate-800 pb-1">
        {CATEGORIES.map((cat) => {
          const Icon = ICON_MAP[cat.icon as keyof typeof ICON_MAP] || Shield;
          const isActive = activeTab === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-all duration-300 border-b-2 ${
                isActive
                  ? 'text-emerald-400 border-emerald-400 bg-emerald-500/10 shadow-[0_-4px_12px_rgba(16,185,129,0.1)]'
                  : 'text-slate-400 border-transparent hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredTools.map((tool) => {
          const isExpanded = expandedTool === tool.name;
          return (
            <div
              key={tool.name}
              className="group relative bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-emerald-500/10"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center border border-slate-700 group-hover:border-emerald-500/50 transition-colors">
                    <Terminal className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white font-mono tracking-tight">{tool.name}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {tool.agents.map((agent: string) => (
                        <span
                          key={agent}
                          className={`px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold rounded border ${AGENT_COLORS[agent] || AGENT_COLORS.auto}`}
                        >
                          {agent}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setExpandedTool(isExpanded ? null : tool.name)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                >
                  {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>
              </div>

              <p className="text-slate-300 text-sm leading-relaxed mb-4">{tool.description}</p>

              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">Unde și cum este utilizat</h4>
                      <p className="text-sm text-slate-400 font-mono bg-slate-950/50 p-3 rounded border border-slate-800/50">
                        {tool.usage}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredTools.length === 0 && (
        <div className="text-center py-20">
          <Search className="w-12 h-12 text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 text-lg">Nu s-au găsit tool-uri care să corespundă căutării.</p>
        </div>
      )}
    </div>
  );
}
