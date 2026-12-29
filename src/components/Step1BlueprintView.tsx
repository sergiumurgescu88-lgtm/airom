import { useState } from 'react';
import { Check, Copy, FileCode2, Folder } from 'lucide-react';
import {
  HEADER_SNIPPET,
  LAYOUT_SNIPPET,
  NEXTJS_FOLDER_TREE,
  SEMANTIC_TOKENS,
  SIDEBAR_SNIPPET,
  TAILWIND_CONFIG_SNIPPET,
} from '@/src/data/step1Blueprint';

type BlueprintTab = 'tree' | 'tailwind' | 'sidebar' | 'header' | 'layout';

const TABS: { id: BlueprintTab; label: string; filename?: string; code?: string }[] = [
  { id: 'tree', label: 'Structură foldere' },
  {
    id: 'tailwind',
    label: 'tailwind.config.ts',
    filename: 'tailwind.config.ts',
    code: TAILWIND_CONFIG_SNIPPET,
  },
  {
    id: 'sidebar',
    label: 'Sidebar.tsx',
    filename: 'src/components/layout/Sidebar.tsx',
    code: SIDEBAR_SNIPPET,
  },
  {
    id: 'header',
    label: 'Header.tsx',
    filename: 'src/components/layout/Header.tsx',
    code: HEADER_SNIPPET,
  },
  {
    id: 'layout',
    label: 'layout.tsx',
    filename: 'src/app/layout.tsx',
    code: LAYOUT_SNIPPET,
  },
];

function buildPlainTreeText(): string {
  return NEXTJS_FOLDER_TREE.map((entry) => `${'  '.repeat(entry.depth)}${entry.path}`).join('\n');
}

export function Step1BlueprintView() {
  const [activeTab, setActiveTab] = useState<BlueprintTab>('tree');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedTab = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted frames
      setCopiedKey(null);
    }
  };

  const copyPayload = activeTab === 'tree' ? buildPlainTreeText() : (selectedTab.code ?? '');

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-10 px-4 py-8 md:px-8 md:py-10">
      {/* Intro heading */}
      <section className="space-y-2.5 max-w-2xl">
        <p className="text-xs font-medium text-accent-ai-text">
          Pasul 1 · Arhitectură &amp; Shell global
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
          Setup și Layout de bază pentru SSociety
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
          Shell-ul activ folosește tema Dark Mode pe bază de <span className="font-mono text-ink-primary">slate-950</span>, Sidebar collapsible cu iconițe <span className="font-mono text-ink-primary">lucide-react</span> și Header global cu cei 3 indicatori live. Selectează un tab mai jos pentru structura Next.js App Router, configurația Tailwind și codul componentelor.
        </p>
      </section>

      {/* Semantic color token strip (4 single-elevation cells divided by hairlines) */}
      <section aria-labelledby="palette-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="palette-heading" className="font-display text-sm font-semibold text-ink-primary">
            Paletă semantică Dark Mode
          </h2>
          <p className="text-xs text-ink-muted">
            Fundal <span className="font-mono text-ink-secondary">#020617</span> · Suprafețe{' '}
            <span className="font-mono text-ink-secondary">#0B1120</span> · Borduri{' '}
            <span className="font-mono text-ink-secondary">#1E293B</span>
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface sm:grid-cols-2 sm:divide-y-0 sm:divide-x-0 lg:grid-cols-4">
          {SEMANTIC_TOKENS.map((token, idx) => (
            <div
              key={token.tailwindClass}
              className={[
                'flex flex-col gap-3 p-4',
                idx % 2 === 1 ? 'sm:border-l sm:border-border-subtle' : '',
                idx >= 2 ? 'sm:border-t sm:border-border-subtle lg:border-t-0' : '',
                idx > 0 ? 'lg:border-l lg:border-border-subtle' : '',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-3 w-3 shrink-0 rounded-[3px] ${token.swatchClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-display text-sm font-semibold text-ink-primary truncate">
                    {token.name}
                  </span>
                </div>
                <span className="font-mono text-xs tabular-nums text-ink-muted shrink-0">
                  {token.hex}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-ink-secondary">{token.role}</p>

              <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-xs">
                <span className={`font-mono ${token.textClass}`}>{token.tailwindClass}</span>
                <span className="font-mono tabular-nums text-ink-muted">{token.contrastNote}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Blueprint Viewer (single-level bordered container) */}
      <section aria-labelledby="blueprint-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="blueprint-heading" className="font-display text-sm font-semibold text-ink-primary">
            Referință tehnică Next.js (App Router)
          </h2>

          {/* Segmented filter tabs (interactive controls) */}
          <div
            role="tablist"
            aria-label="Fișiere Pasul 1"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-border-subtle bg-surface p-1"
          >
            {TABS.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={[
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                    active
                      ? 'bg-surface-hover text-ink-primary'
                      : 'text-ink-secondary hover:text-ink-primary',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
          {/* Toolbar inside viewer */}
          <div className="flex h-12 items-center justify-between gap-4 border-b border-border-subtle px-4">
            <span className="font-mono text-xs text-ink-secondary truncate">
              {activeTab === 'tree'
                ? 'ssociety-dashboard/ — App Router architecture'
                : selectedTab.filename}
            </span>

            <button
              type="button"
              onClick={() => handleCopy(activeTab, copyPayload)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
            >
              {copiedKey === activeTab ? (
                <>
                  <Check className="h-3.5 w-3.5 text-scope-in-text" />
                  <span className="text-scope-in-text">Copiat</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiază</span>
                </>
              )}
            </button>
          </div>

          {/* Content area */}
          {activeTab === 'tree' ? (
            <div className="divide-y divide-border-subtle/70">
              {NEXTJS_FOLDER_TREE.map((entry, idx) => (
                <div
                  key={`${entry.path}-${idx}`}
                  className="grid grid-cols-1 gap-1 px-4 py-2.5 text-xs transition-colors hover:bg-surface-elevated sm:grid-cols-[minmax(0,300px)_1fr] sm:items-center sm:gap-6"
                >
                  <div
                    className="flex items-center gap-2 font-mono min-w-0"
                    style={{ paddingLeft: `${entry.depth * 18}px` }}
                  >
                    {entry.type === 'dir' ? (
                      <Folder className="h-3.5 w-3.5 shrink-0 text-accent-ai-text" />
                    ) : (
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    )}
                    <span
                      className={
                        entry.type === 'dir'
                          ? 'font-medium text-ink-primary truncate'
                          : 'text-ink-secondary truncate'
                      }
                    >
                      {entry.path}
                    </span>
                  </div>
                  <p className="text-ink-muted sm:text-ink-secondary">{entry.note}</p>
                </div>
              ))}
            </div>
          ) : (
            <pre className="overflow-x-auto bg-surface-elevated p-5 font-mono text-[12.5px] leading-relaxed text-ink-primary">
              <code>{selectedTab.code}</code>
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}
