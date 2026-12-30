import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Cpu,
  Gauge,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  MOCK_NOISE_PROFILES as NOISE_PROFILES,
  MOCK_SETTINGS as DEFAULT_SETTINGS,
} from '@/src/lib/mock-data';
import type {
  NoiseMode,
  RotationStrategy,
  SettingsState,
} from '@/src/data/settingsData';

interface SettingsPageProps {
  settings: SettingsState;
  budgetLimitUsd: number;
  onChangeSettings: (next: SettingsState) => void;
  onChangeBudgetLimitUsd: (nextLimit: number) => void;
}

type SectionKey = 'llm' | 'budgets' | 'noise' | 'security';

interface ToggleSwitchProps {
  id: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  tone?: 'green' | 'blue' | 'yellow';
}

function ToggleSwitch({
  id,
  checked,
  onChange,
  label,
  tone = 'green',
}: ToggleSwitchProps) {
  const activeClasses =
    tone === 'blue'
      ? 'border-accent-ai/70 bg-accent-ai/30'
      : tone === 'yellow'
        ? 'border-approval-pending/70 bg-approval-pending/30'
        : 'border-scope-in/70 bg-scope-in/30';
  const knobClasses =
    tone === 'blue'
      ? 'bg-accent-ai'
      : tone === 'yellow'
        ? 'bg-approval-pending'
        : 'bg-scope-in';

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
        checked ? activeClasses : 'border-border-strong bg-canvas',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'inline-block h-4 w-4 rounded-full transition-transform duration-150',
          checked ? `translate-x-[22px] ${knobClasses}` : 'translate-x-[3px] bg-ink-secondary',
        ].join(' ')}
      />
    </button>
  );
}

export function SettingsPage({
  settings,
  budgetLimitUsd,
  onChangeSettings,
  onChangeBudgetLimitUsd,
}: SettingsPageProps) {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    llm: true,
    budgets: true,
    noise: true,
    security: true,
  });
  const [apiStatus, setApiStatus] = useState<'checking'|'online'|'offline'>('checking');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testLoading, setTestLoading] = useState(false);

  useEffect(() => {
    fetch('/api/health')
      .then(r => r.json())
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'));
  }, []);

  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const moveProvider = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= settings.providers.length) return;
    const copy = [...settings.providers];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    onChangeSettings({ ...settings, providers: copy });
  };

  const toggleProvider = (id: string) => {
    onChangeSettings({
      ...settings,
      providers: settings.providers.map((p) =>
        p.id === id ? { ...p, enabled: !p.enabled } : p,
      ),
    });
  };

  const updateProviderModel = (id: string, model: string) => {
    onChangeSettings({
      ...settings,
      providers: settings.providers.map((p) =>
        p.id === id ? { ...p, model } : p,
      ),
    });
  };


  const testOllamaConnection = async (providerId: string) => {
    const provider = settings.providers.find((p) => p.id === providerId);
    if (!provider) return;
    setTestLoading(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/ollama/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: provider.model,
          messages: [{ role: 'user', content: 'Say hello in exactly 3 words.' }],
          options: { num_predict: 20 },
        }),
      });
      const data = await res.json();
      if (data.error) {
        setTestResult(`❌ Eroare: ${data.error}`);
      } else {
        const reply = data.message?.content || '(fără răspuns)';
        setTestResult(`✅ ${provider.name} (${provider.model}): "${reply}"`);
      }
    } catch (err: any) {
      setTestResult(`❌ Eroare rețea: ${err.message || err}`);
    } finally {
      setTestLoading(false);
    }
  };

  const handleSave = () => {
    const time = new Date().toLocaleTimeString('ro-RO', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    setSavedNotice(`Configurația a fost salvată (${time})`);
    window.setTimeout(() => setSavedNotice(null), 3200);
  };

  const handleReset = () => {
    onChangeSettings(DEFAULT_SETTINGS);
    onChangeBudgetLimitUsd(100);
    setSavedNotice('Valorile implicite au fost restaurate.');
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const activeNoise = NOISE_PROFILES[settings.noiseMode];

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono text-ink-secondary">/settings</span>
            <span aria-hidden="true">·</span>
            <span>Configurare Sistem</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
            Setări Platformă SSociety
          </h1>
          <p className="text-sm text-ink-secondary">
            Administrează failover-ul LLM, limitele de buget, profilul de zgomot și postura de securitate. Modificările pe Sandbox și buget se reflectă live în Header.
          </p>
        </div>
      </div>

      {/* SECTION 1: LLM Profiles (Failover & Rotation) */}
      <section className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md">
        <button
          type="button"
          onClick={() => toggleSection('llm')}
          aria-expanded={openSections.llm}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ai"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Cpu className="h-4 w-4 shrink-0 text-accent-ai-text" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-ink-primary">
                LLM Profiles
              </h2>
              <p className="text-xs text-ink-muted truncate">
                Failover și rotație între Anthropic, OpenAI și Ollama (fără chei API în client)
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ${
              openSections.llm ? 'rotate-180 text-ink-primary' : ''
            }`}
          />
        </button>

        {openSections.llm && (
          <div className="space-y-5 border-t border-border-subtle p-5">
            {/* Rotation Strategy */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-medium text-ink-secondary">
                Strategie rotație / failover
              </span>
              <div
                role="tablist"
                aria-label="Strategie rotație LLM"
                className="flex flex-wrap items-center gap-0.5 rounded-md border border-border-subtle bg-canvas p-0.5"
              >
                {(
                  [
                    { id: 'failover', label: 'Failover Chain' },
                    { id: 'round-robin', label: 'Round-Robin' },
                    { id: 'cost-aware', label: 'Cost-Aware' },
                  ] as { id: RotationStrategy; label: string }[]
                ).map((item) => {
                  const active = settings.rotationStrategy === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() =>
                        onChangeSettings({ ...settings, rotationStrategy: item.id })
                      }
                      className={[
                        'rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                        active
                          ? 'bg-surface-hover text-ink-primary'
                          : 'text-ink-muted hover:text-ink-primary',
                      ].join(' ')}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {/* Test result display */}
              {testResult && (
                <div className="mt-4 rounded-md border border-border-subtle bg-canvas px-3 py-2 text-xs font-mono text-ink-secondary">
                  {testResult}
                </div>
              )}
            </div>

            {/* Provider priority list */}
            <div className="divide-y divide-border-subtle overflow-hidden rounded-md border border-border-subtle bg-canvas/40">
              {settings.providers.map((provider, index) => (
                <div
                  key={provider.id}
                  className="flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border-subtle bg-surface font-mono text-xs tabular-nums text-ink-secondary">
                      {index + 1}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-display text-sm font-semibold text-ink-primary">
                          {provider.name}
                        </span>
                        <span className="text-ink-muted" aria-hidden="true">
                          ·
                        </span>
                        <span className={provider.enabled ? 'text-accent-ai-text' : 'text-ink-muted'}>
                          {index === 0 ? 'Primary' : `Fallback #${index}`}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {provider.runtimeSource} · timeout {provider.timeoutSec}s
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <select
                      aria-label={`Model pentru ${provider.name}`}
                      value={provider.model}
                      onChange={(e) => updateProviderModel(provider.id, e.target.value)}
                      className="h-8 rounded-md border border-border-subtle bg-surface px-2.5 font-mono text-xs text-ink-primary focus:border-accent-ai focus:outline-none focus:ring-2 focus:ring-accent-ai/40"
                    >
                      {provider.availableModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveProvider(index, -1)}
                        disabled={index === 0}
                        aria-label={`Crește prioritatea ${provider.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink-primary disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveProvider(index, 1)}
                        disabled={index === settings.providers.length - 1}
                        aria-label={`Scade prioritatea ${provider.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink-primary disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <ToggleSwitch
                      id={`toggle-provider-${provider.id}`}
                      checked={provider.enabled}
                      onChange={() => toggleProvider(provider.id)}
                      label={`Activează ${provider.name}`}
                      tone="blue"
                    />
                    {/* Test Connection button */}
                    <button
                      type="button"
                      onClick={() => testOllamaConnection(provider.id)}
                      disabled={testLoading}
                      className="inline-flex items-center gap-1.5 rounded-md border border-accent-ai/50 bg-accent-ai/20 px-2.5 py-1 text-xs font-medium text-accent-ai-text transition-all hover:bg-accent-ai/30 disabled:opacity-50"
                    >
                      {testLoading ? '⏳' : '▶'} Test
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: Budgets & Limits */}
      <section className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md">
        <button
          type="button"
          onClick={() => toggleSection('budgets')}
          aria-expanded={openSections.budgets}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ai"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Sliders className="h-4 w-4 shrink-0 text-approval-text" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-ink-primary">
                Budgets &amp; Limits
              </h2>
              <p className="text-xs text-ink-muted truncate">
                Task Budget Tokens, Intent Budget Turns și plafonul sesiunii LLM
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ${
              openSections.budgets ? 'rotate-180 text-ink-primary' : ''
            }`}
          />
        </button>

        {openSections.budgets && (
          <div className="grid grid-cols-1 gap-6 border-t border-border-subtle p-5 md:grid-cols-3">
            {/* Task Budget Tokens */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="task-budget-tokens"
                  className="text-xs font-medium text-ink-primary"
                >
                  Task Budget Tokens
                </label>
                <span className="font-mono text-xs font-semibold tabular-nums text-accent-ai-text">
                  {settings.taskBudgetTokens.toLocaleString('ro-RO')}
                </span>
              </div>
              <input
                id="task-budget-tokens"
                type="range"
                min={25000}
                max={500000}
                step={5000}
                value={settings.taskBudgetTokens}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    taskBudgetTokens: Number(e.target.value),
                  })
                }
                className="w-full cursor-pointer accent-accent-ai"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={25000}
                  max={500000}
                  step={5000}
                  aria-label="Valoare numerică Task Budget Tokens"
                  value={settings.taskBudgetTokens}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      taskBudgetTokens: Math.max(
                        25000,
                        Math.min(500000, Number(e.target.value) || 25000),
                      ),
                    })
                  }
                  className="h-8 w-full rounded-md border border-border-subtle bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink-primary focus:border-accent-ai focus:outline-none"
                />
                <span className="text-[11px] text-ink-muted shrink-0">tokens</span>
              </div>
            </div>

            {/* Intent Budget Turns */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="intent-budget-turns"
                  className="text-xs font-medium text-ink-primary"
                >
                  Intent Budget Turns
                </label>
                <span className="font-mono text-xs font-semibold tabular-nums text-approval-text">
                  {settings.intentBudgetTurns} turns
                </span>
              </div>
              <input
                id="intent-budget-turns"
                type="range"
                min={4}
                max={40}
                step={1}
                value={settings.intentBudgetTurns}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    intentBudgetTurns: Number(e.target.value),
                  })
                }
                className="w-full cursor-pointer accent-approval-pending"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={4}
                  max={40}
                  step={1}
                  aria-label="Valoare numerică Intent Budget Turns"
                  value={settings.intentBudgetTurns}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      intentBudgetTurns: Math.max(
                        4,
                        Math.min(40, Number(e.target.value) || 4),
                      ),
                    })
                  }
                  className="h-8 w-full rounded-md border border-border-subtle bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink-primary focus:border-accent-ai focus:outline-none"
                />
                <span className="text-[11px] text-ink-muted shrink-0">pași</span>
              </div>
            </div>

            {/* Session Budget USD (live synced with Header) */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="session-budget-usd"
                  className="text-xs font-medium text-ink-primary"
                >
                  Session LLM Cap
                </label>
                <span className="font-mono text-xs font-semibold tabular-nums text-scope-in-text">
                  ${budgetLimitUsd}
                </span>
              </div>
              <input
                id="session-budget-usd"
                type="range"
                min={25}
                max={200}
                step={5}
                value={budgetLimitUsd}
                onChange={(e) => onChangeBudgetLimitUsd(Number(e.target.value))}
                className="w-full cursor-pointer accent-scope-in"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={25}
                  max={200}
                  step={5}
                  aria-label="Valoare numerică Session LLM Cap USD"
                  value={budgetLimitUsd}
                  onChange={(e) =>
                    onChangeBudgetLimitUsd(
                      Math.max(25, Math.min(200, Number(e.target.value) || 25)),
                    )
                  }
                  className="h-8 w-full rounded-md border border-border-subtle bg-canvas px-2.5 font-mono text-xs tabular-nums text-ink-primary focus:border-accent-ai focus:outline-none"
                />
                <span className="text-[11px] text-ink-muted shrink-0">USD</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 3: Noise Governor */}
      <section className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md">
        <button
          type="button"
          onClick={() => toggleSection('noise')}
          aria-expanded={openSections.noise}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ai"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Gauge className="h-4 w-4 shrink-0 text-scope-in-text" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-ink-primary">
                Noise Governor
              </h2>
              <p className="text-xs text-ink-muted truncate">
                Controlul rate-limit-urilor per host pentru protejarea sistemelor țintă
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ${
              openSections.noise ? 'rotate-180 text-ink-primary' : ''
            }`}
          />
        </button>

        {openSections.noise && (
          <div className="space-y-4 border-t border-border-subtle p-5">
            <div
              role="radiogroup"
              aria-label="Profil Noise Governor"
              className="grid grid-cols-1 gap-3 md:grid-cols-3"
            >
              {(['quiet', 'balanced', 'aggressive'] as NoiseMode[]).map((mode) => {
                const profile = NOISE_PROFILES[mode];
                const selected = settings.noiseMode === mode;

                const accentRing =
                  mode === 'quiet'
                    ? 'border-emerald-500/60 bg-scope-in-soft/30 shadow-md shadow-emerald-500/20'
                    : mode === 'balanced'
                      ? 'border-blue-500/60 bg-accent-ai-soft/30 shadow-md shadow-blue-500/20'
                      : 'border-red-500/60 bg-scope-out-soft/30 shadow-md shadow-red-500/20';

                const accentText =
                  mode === 'quiet'
                    ? 'text-scope-in-text'
                    : mode === 'balanced'
                      ? 'text-accent-ai-text'
                      : 'text-scope-out-text';

                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChangeSettings({ ...settings, noiseMode: mode })}
                    className={[
                      'flex flex-col gap-2.5 rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai',
                      selected
                        ? accentRing
                        : 'border-border-subtle bg-canvas/50 hover:border-border-strong',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-display text-sm font-semibold ${
                          selected ? accentText : 'text-ink-primary'
                        }`}
                      >
                        {profile.label}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-ink-secondary">
                        {profile.reqPerSecPerHost} req/s
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {profile.description}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 font-mono text-[11px] tabular-nums text-ink-muted">
                      <span>Conc: {profile.maxConcurrency}</span>
                      <span aria-hidden="true">·</span>
                      <span>Burst: {profile.burstCap}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-ink-muted">
              Profil activ:{' '}
              <span className="font-medium text-ink-primary">{activeNoise.label}</span> —{' '}
              {activeNoise.recommendation}
            </p>
          </div>
        )}
      </section>

      {/* SECTION 4: Security Posture */}
      <section className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 backdrop-blur-md">
        <button
          type="button"
          onClick={() => toggleSection('security')}
          aria-expanded={openSections.security}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ai"
        >
          <div className="flex items-center gap-3 min-w-0">
            <ShieldCheck className="h-4 w-4 shrink-0 text-scope-in-text" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-ink-primary">
                Security Posture
              </h2>
              <p className="text-xs text-ink-muted truncate">
                Gărzi obligatorii pentru izolarea output-urilor, sandbox și criptarea dovezilor
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ${
              openSections.security ? 'rotate-180 text-ink-primary' : ''
            }`}
          />
        </button>

        {openSections.security && (
          <div className="divide-y divide-border-subtle border-t border-border-subtle">
            {/* 1. Untrusted-output boundary */}
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-display text-sm font-semibold text-ink-primary">
                    Untrusted-output boundary
                  </span>
                  <span
                    className={`font-mono font-medium ${
                      settings.untrustedOutputBoundary
                        ? 'text-scope-in-text'
                        : 'text-approval-text'
                    }`}
                  >
                    ({settings.untrustedOutputBoundary ? 'ON' : 'OFF'})
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">
                  Încapsulează toate răspunsurile HTTP/Bash brute cu delimitatorul vizual UNTRUSTED_OUTPUT împotriva prompt injection.
                </p>
              </div>

              <ToggleSwitch
                id="posture-untrusted"
                checked={settings.untrustedOutputBoundary}
                onChange={() =>
                  onChangeSettings({
                    ...settings,
                    untrustedOutputBoundary: !settings.untrustedOutputBoundary,
                  })
                }
                label="Toggle Untrusted-output boundary"
                tone="green"
              />
            </div>

            {/* 2. Sandbox Enforcement (live synced with Header) */}
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-display text-sm font-semibold text-ink-primary">
                    Sandbox Enforcement
                  </span>
                  <span
                    className={`font-mono font-medium ${
                      settings.sandboxEnforcement
                        ? 'text-scope-in-text'
                        : 'text-scope-out-text'
                    }`}
                  >
                    ({settings.sandboxEnforcement ? 'Required' : 'Bypassed'})
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">
                  Izolează uneltele active în container rootless cu egress allowlist strict. Sincronizat direct cu indicatorul Sandbox din Header.
                </p>
                {!settings.sandboxEnforcement && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-scope-out-text">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Avertisment: dezactivarea nu este recomandată în producție.</span>
                  </p>
                )}
              </div>

              <ToggleSwitch
                id="posture-sandbox"
                checked={settings.sandboxEnforcement}
                onChange={() =>
                  onChangeSettings({
                    ...settings,
                    sandboxEnforcement: !settings.sandboxEnforcement,
                  })
                }
                label="Toggle Sandbox Enforcement"
                tone="green"
              />
            </div>

            {/* 3. Encryption at Rest */}
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-scope-in-text" />
                  <span className="font-display text-sm font-semibold text-ink-primary">
                    Encryption at Rest
                  </span>
                  <span
                    className={`font-mono font-medium ${
                      settings.encryptionAtRest
                        ? 'text-scope-in-text'
                        : 'text-approval-text'
                    }`}
                  >
                    ({settings.encryptionAtRest ? 'Active' : 'Disabled'})
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">
                  Protejează arhivele Recording Proxy, dovezile verbatim și audit trail-ul folosind criptare AES-256-GCM.
                </p>
              </div>

              <ToggleSwitch
                id="posture-encryption"
                checked={settings.encryptionAtRest}
                onChange={() =>
                  onChangeSettings({
                    ...settings,
                    encryptionAtRest: !settings.encryptionAtRest,
                  })
                }
                label="Toggle Encryption at Rest"
                tone="green"
              />
            </div>
          </div>
        )}
      </section>

      {/* Bottom Save / Reset Action Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-700/50 bg-slate-900/80 px-5 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-ink-muted">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-scope-in-text">
              <Check className="h-3.5 w-3.5" />
              <span>{savedNotice}</span>
            </span>
          ) : (
            <span>Toate modificările sunt aplicate instant în sesiunea curentă.</span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-subtle bg-canvas px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Resetează</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-accent-ai/60 bg-accent-ai-soft/60 px-4 text-xs font-semibold text-accent-ai-text transition-colors hover:bg-accent-ai-soft/90 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Salvează configurația</span>
          </button>
        </div>
      </div>
    </div>
  );
}
