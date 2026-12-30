import {
  Activity,
  Bot,
  Crosshair,
  FileCode2,
  FileWarning,
  GitBranch,
  GlobeLock,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserCheck,
  Wrench,
  Target,
  MessageSquare,
} from 'lucide-react';
import type { NavItem } from '@/src/types/navigation';

export const SSociety_NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/',
    group: 'Platform',
    icon: LayoutDashboard,
    plannedStep: 'Pasul 2',
    summary:
      'Command Center cu indicatori KPI, Force-Directed Coverage Graph și flux de activitate în timp real.',
  },
  {
    id: 'blueprint',
    label: 'Blueprint (Step 1)',
    path: '/blueprint',
    group: 'Platform',
    icon: FileCode2,
    plannedStep: 'Pasul 1',
    summary:
      'Structura recomandată Next.js App Router, tema Dark Mode Tailwind și componentele de bază Sidebar & Header.',
  },
  {
    id: 'engagements',
    label: 'Engagements',
    path: '/engagements',
    group: 'Operations',
    icon: Crosshair,
    plannedStep: 'Pasul 2',
    summary: 'Workspace pentru gestionarea sesiunilor de testare autonomă, ținte și calendare de execuție.',
  },
  {
    id: 'scope',
    label: 'Scope & Rules',
    path: '/scope',
    group: 'Operations',
    icon: GlobeLock,
    plannedStep: 'Pasul 2',
    summary: 'Definirea strictă a domeniilor In-Scope (verde) și blocarea automată Out-of-Scope (roșu).',
  },
  {
    id: 'graphs',
    label: 'Dual Graphs',
    path: '/graphs',
    group: 'Operations',
    icon: GitBranch,
    plannedStep: 'Pasul 4',
    summary: 'Corelare vizuală între Asset Graph și Exploration Graph folosind Anchors cauzale.',
  },
  {
    id: 'agents',
    label: 'Task Execution',
    path: '/tasks/TASK-042',
    group: 'Operations',
    icon: Bot,
    plannedStep: 'Pasul 3',
    summary:
      'Split View detaliat cu Planner’s Mind (Goal → Intent), consolă Worker Execution și izolare UNTRUSTED_OUTPUT.',
  },
  {
    id: 'proxy',
    label: 'Proxy Traffic',
    path: '/proxy',
    group: 'Operations',
    icon: Activity,
    plannedStep: 'Pasul 3',
    summary: 'Inspector HTTP/HTTPS conectat la Recording Proxy pentru audit complet al cererilor.',
  },
  {
    id: 'findings',
    label: 'Findings',
    path: '/findings',
    group: 'Governance',
    icon: FileWarning,
    plannedStep: 'Pasul 4',
    summary: 'Registru de vulnerabilități validate cu severitate CVSS, dovezi reproductibile și remedieri.',
  },
  {
    id: 'approvals',
    label: 'Approvals Queue',
    path: '/approvals',
    group: 'Governance',
    icon: UserCheck,
    pendingCount: 3,
    plannedStep: 'Pasul 4',
    summary: 'Poartă Human-in-the-Loop pentru acțiuni sensibile aflate în așteptarea aprobării.',
  },
  {
    id: 'sandbox',
    label: 'Sandbox Policy',
    path: '/sandbox',
    group: 'Governance',
    icon: ShieldCheck,
    plannedStep: 'Pasul 5',
    summary: 'Politici de izolare container, limite egress și reguli de protecție a rețelei.',
  },
  {
    id: 'tools',
    label: 'Tools & Capabilities',
    path: '/tools',
    group: 'Governance',
    icon: Wrench,
    plannedStep: 'Pasul 6',
    summary: 'Documentație completă pentru cele 94 de tool-uri de sistem, descrieri și legături cu agenții autonomi.',
  },
  {
    id: 'target',
    label: 'Target Analyzer',
    path: '/target',
    group: 'Operations',
    icon: Target,
    plannedStep: 'Pasul 7',
    summary: 'Analiză completă a infrastructurii țintă — DNS, HTTP, porturi, WHOIS și security headers în timp real.',
  },
  {
    id: 'chat',
    label: 'Chat AI',
    path: '/chat',
    group: 'Operations',
    icon: MessageSquare,
    plannedStep: 'Pasul 8',
    summary: 'Asistent AI local (qwen2.5-coder:7b) — chat privat, zero cost, fără cloud.',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    group: 'Governance',
    icon: Settings,
    plannedStep: 'Pasul 5',
    summary: 'Configurare globală a bugetului LLM, chei de integrare și permisiuni RBAC.',
  },
];

export interface SemanticToken {
  name: string;
  tailwindClass: string;
  hex: string;
  role: string;
  swatchClass: string;
  textClass: string;
  contrastNote: string;
}

export const SEMANTIC_TOKENS: SemanticToken[] = [
  {
    name: 'Success / In-Scope',
    tailwindClass: 'scope-in',
    hex: '#10B981',
    role: 'Ținte autorizate, Sandbox Enforced, Proxy activ',
    swatchClass: 'bg-scope-in',
    textClass: 'text-scope-in-text',
    contrastNote: 'emerald-400 / slate-950 · 9.6:1',
  },
  {
    name: 'Critical / Out-of-Scope',
    tailwindClass: 'scope-out',
    hex: '#EF4444',
    role: 'Vulnerabilități critice, blocări Out-of-Scope, opriri',
    swatchClass: 'bg-scope-out',
    textClass: 'text-scope-out-text',
    contrastNote: 'red-400 / slate-950 · 6.8:1',
  },
  {
    name: 'AI Processing',
    tailwindClass: 'accent-ai',
    hex: '#3B82F6',
    role: 'Execuție agenți autonomi, buget LLM nominal',
    swatchClass: 'bg-accent-ai',
    textClass: 'text-accent-ai-text',
    contrastNote: 'blue-400 / slate-950 · 7.1:1',
  },
  {
    name: 'Pending Approval',
    tailwindClass: 'approval-pending',
    hex: '#EAB308',
    role: 'Acțiuni Human-in-the-Loop, prag buget ≥ 75%',
    swatchClass: 'bg-approval-pending',
    textClass: 'text-approval-text',
    contrastNote: 'yellow-400 / slate-950 · 11.9:1',
  },
];

export interface TreeEntry {
  path: string;
  type: 'dir' | 'file';
  depth: number;
  note: string;
}

export const NEXTJS_FOLDER_TREE: TreeEntry[] = [
  { path: 'ssociety-dashboard/', type: 'dir', depth: 0, note: 'Rădăcina proiectului Next.js (App Router)' },
  { path: 'src/', type: 'dir', depth: 1, note: 'Cod sursă izolat' },
  { path: 'app/', type: 'dir', depth: 2, note: 'Rute App Router & layout-uri server-first' },
  { path: 'layout.tsx', type: 'file', depth: 3, note: 'Shell global (Dark Mode, fonturi, Sidebar + Header)' },
  { path: 'globals.css', type: 'file', depth: 3, note: 'Directive Tailwind & tokeni CSS de bază' },
  { path: 'page.tsx', type: 'file', depth: 3, note: 'Dashboard Overview (/) — Pasul 2' },
  { path: '(console)/', type: 'dir', depth: 3, note: 'Route group pentru modulele operaționale' },
  { path: 'engagements/', type: 'dir', depth: 4, note: 'Sesiuni pentest autonome & listă ținte' },
  { path: 'scope/', type: 'dir', depth: 4, note: 'Politici In-Scope / Out-of-Scope' },
  { path: 'agents/', type: 'dir', depth: 4, note: 'Execuție și trasabilitate agenți AI' },
  { path: 'proxy/', type: 'dir', depth: 4, note: 'Log trafic HTTP/HTTPS (Recording Proxy)' },
  { path: 'approvals/', type: 'dir', depth: 4, note: 'Coadă aprobări Human-in-the-Loop' },
  { path: 'findings/', type: 'dir', depth: 4, note: 'Vulnerabilități validate & export' },
  { path: 'sandbox/', type: 'dir', depth: 4, note: 'Reguli container & egress firewall' },
  { path: 'settings/', type: 'dir', depth: 4, note: 'Buget LLM, RBAC și integrări' },
  { path: 'components/', type: 'dir', depth: 2, note: 'Componente UI reutilizabile' },
  { path: 'layout/', type: 'dir', depth: 3, note: 'Shell aplicație' },
  { path: 'AppShell.tsx', type: 'file', depth: 4, note: 'Client wrapper pentru starea collapsible/drawer' },
  { path: 'Sidebar.tsx', type: 'file', depth: 4, note: 'Navigație principală collapsible (lucide-react)' },
  { path: 'Header.tsx', type: 'file', depth: 4, note: 'Header global + 3 indicatori live' },
  { path: 'ui/', type: 'dir', depth: 3, note: 'Primitive accesibile (button, popover, table)' },
  { path: 'features/', type: 'dir', depth: 2, note: 'Module izolate per domeniu (pas cu pas)' },
  { path: 'lib/', type: 'dir', depth: 2, note: 'Utilitare (cn, formatters, clienți API)' },
  { path: 'types/', type: 'dir', depth: 2, note: 'Tipuri TypeScript pentru rute și telemetrie' },
  { path: 'tailwind.config.ts', type: 'file', depth: 1, note: 'Configurația semantică Dark Mode SSociety' },
  { path: 'tsconfig.json', type: 'file', depth: 1, note: 'Path alias @/* și strict TypeScript' },
];

export const TAILWIND_CONFIG_SNIPPET = `import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/features/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-public-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        canvas: '#020617',            // slate-950 (dominant background)
        surface: {
          DEFAULT: '#0B1120',         // sidebar, header, structural panels
          elevated: '#0F172A',        // slate-900 (popovers, code blocks)
          hover: '#1E293B',           // slate-800 (interactive hover)
        },
        border: {
          subtle: '#1E293B',          // slate-800
          strong: '#334155',          // slate-700
        },
        ink: {
          primary: '#F1F5F9',         // slate-100
          secondary: '#94A3B8',       // slate-400
          muted: '#64748B',           // slate-500
        },
        // Semantic SSociety security palette
        scope: {
          in: '#10B981',              // emerald-500 (success / in-scope)
          'in-text': '#34D399',       // emerald-400 (AA contrast text)
          out: '#EF4444',             // red-500 (critical / out-of-scope)
          'out-text': '#F87171',      // red-400 (AA contrast text)
        },
        accent: {
          ai: '#3B82F6',              // blue-500 (AI agent processing)
          'ai-text': '#60A5FA',       // blue-400 (AA contrast text)
        },
        approval: {
          pending: '#EAB308',         // yellow-500 (pending approvals)
          text: '#FACC15',            // yellow-400 (AA contrast text)
        },
      },
    },
  },
  plugins: [],
};

export default config;`;

export const LAYOUT_SNIPPET = `// src/app/layout.tsx
import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans, Public_Sans } from 'next/font/google';
import { AppShell } from '@/components/layout/AppShell';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-public-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'SSociety — Autonomous Penetration Testing',
  description: 'Dashboard operațional pentru testare de penetrare autonomă și guvernanță AI.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ro"
      className={\`dark \${plusJakarta.variable} \${publicSans.variable} \${jetbrainsMono.variable}\`}
    >
      <body className="bg-canvas text-ink-primary font-sans antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}`;

export const SIDEBAR_SNIPPET = `// src/components/layout/Sidebar.tsx ('use client')
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import { SSociety_NAV_ITEMS } from '@/types/navigation';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Navigație principală SSociety"
      className={\`flex h-screen flex-col border-r border-border-subtle bg-surface transition-[width] duration-200 \${
        collapsed ? 'w-[72px]' : 'w-64'
      }\`}
    >
      <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
        <Link href="/" className="flex items-center gap-2.5 text-ink-primary">
          <Shield className="h-5 w-5 shrink-0 text-accent-ai-text" strokeWidth={2} />
          {!collapsed && (
            <span className="font-display text-base font-bold tracking-tight whitespace-nowrap">
              SSociety
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Extinde meniul lateral' : 'Restrânge meniul lateral'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SSociety_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.path;
          return (
            <Link
              key={item.id}
              href={item.path}
              title={collapsed ? item.label : undefined}
              aria-current={active ? 'page' : undefined}
              className={\`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap \${
                active
                  ? 'bg-surface-hover text-ink-primary'
                  : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary'
              }\`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && item.pendingCount ? (
                <span className="ml-auto font-mono text-xs tabular-nums text-approval-text">
                  {item.pendingCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}`;

export const HEADER_SNIPPET = `// src/components/layout/Header.tsx ('use client')
'use client';

import { Activity, Cpu, Menu, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  routeTitle: string;
  sandboxEnforced: boolean;
  proxyActive: boolean;
  budgetUsedUsd: number;
  budgetLimitUsd: number;
  onOpenMobileMenu: () => void;
}

export function Header({
  routeTitle,
  sandboxEnforced,
  proxyActive,
  budgetUsedUsd,
  budgetLimitUsd,
  onOpenMobileMenu,
}: HeaderProps) {
  const ratio = Math.min(100, Math.round((budgetUsedUsd / budgetLimitUsd) * 100));
  const budgetTone =
    ratio >= 90 ? 'bg-scope-out' : ratio >= 75 ? 'bg-approval-pending' : 'bg-accent-ai';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-6 border-b border-border-subtle bg-surface/95 px-4 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Deschide meniul"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-hover lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 text-sm whitespace-nowrap truncate">
          <span className="text-ink-muted">SSociety</span>
          <span className="text-ink-muted" aria-hidden="true">/</span>
          <span className="font-display font-semibold text-ink-primary truncate">{routeTitle}</span>
        </div>
      </div>

      {/* 3 indicatori de status în timp real */}
      <div className="flex items-center gap-5 shrink-0 text-xs">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <ShieldCheck
            className={\`h-4 w-4 \${sandboxEnforced ? 'text-scope-in-text' : 'text-scope-out-text'}\`}
          />
          <span className="text-ink-secondary">Sandbox:</span>
          <span className={\`font-medium \${sandboxEnforced ? 'text-scope-in-text' : 'text-scope-out-text'}\`}>
            {sandboxEnforced ? 'Enforced' : 'Bypassed'}
          </span>
        </div>

        <span className="h-4 w-px bg-border-subtle" aria-hidden="true" />

        <div className="flex items-center gap-2 whitespace-nowrap">
          <Activity
            className={\`h-4 w-4 \${proxyActive ? 'text-scope-in-text' : 'text-approval-text'}\`}
          />
          <span className="text-ink-secondary">Recording Proxy:</span>
          <span className={\`font-medium \${proxyActive ? 'text-scope-in-text' : 'text-approval-text'}\`}>
            {proxyActive ? 'Active' : 'Paused'}
          </span>
        </div>

        <span className="h-4 w-px bg-border-subtle" aria-hidden="true" />

        <div className="flex items-center gap-3 whitespace-nowrap">
          <div className="flex items-center gap-1.5 text-ink-secondary">
            <Cpu className="h-4 w-4 text-accent-ai-text" />
            <span>LLM Budget</span>
          </div>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-hover">
            <div
              className={\`h-full transition-[width] duration-200 \${budgetTone}\`}
              style={{ width: \`\${ratio}%\` }}
            />
          </div>
          <span className="font-mono tabular-nums text-ink-primary">
            \${budgetUsedUsd.toFixed(0)}/\${budgetLimitUsd.toFixed(0)}
          </span>
        </div>
      </div>
    </header>
  );
}`;
