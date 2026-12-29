export type RotationStrategy = 'failover' | 'round-robin' | 'cost-aware';
export type NoiseMode = 'quiet' | 'balanced' | 'aggressive';

export interface LlmProviderProfile {
  id: 'anthropic' | 'openai' | 'ollama';
  name: string;
  model: string;
  availableModels: string[];
  runtimeSource: string;
  timeoutSec: number;
  enabled: boolean;
  roleLabel: string;
}

export interface NoiseProfileSpec {
  id: NoiseMode;
  label: string;
  reqPerSecPerHost: number;
  maxConcurrency: number;
  burstCap: number;
  description: string;
  recommendation: string;
}

export interface SettingsState {
  rotationStrategy: RotationStrategy;
  providers: LlmProviderProfile[];
  taskBudgetTokens: number;
  intentBudgetTurns: number;
  noiseMode: NoiseMode;
  untrustedOutputBoundary: boolean;
  sandboxEnforcement: boolean;
  encryptionAtRest: boolean;
}

export const NOISE_PROFILES: Record<NoiseMode, NoiseProfileSpec> = {
  quiet: {
    id: 'quiet',
    label: 'Quiet',
    reqPerSecPerHost: 2,
    maxConcurrency: 2,
    burstCap: 4,
    description:
      'Profil conservator pentru medii sensibile sau producție cu WAF strict. Minimizează alertele false și amprenta de trafic.',
    recommendation: 'Maxim 2 req/sec per host · latență redusă asupra țintei',
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    reqPerSecPerHost: 8,
    maxConcurrency: 4,
    burstCap: 12,
    description:
      'Echilibru optim între viteza de acoperire a endpoint-urilor și stabilitatea aplicației țintă monitorizate prin Recording Proxy.',
    recommendation: 'Maxim 8 req/sec per host · recomandat pentru staging',
  },
  aggressive: {
    id: 'aggressive',
    label: 'Aggressive',
    reqPerSecPerHost: 24,
    maxConcurrency: 10,
    burstCap: 32,
    description:
      'Scanare rapidă destinată exclusiv mediilor izolate de laborator sau sandbox dedicat, cu aprobare prealabilă.',
    recommendation: 'Maxim 24 req/sec per host · doar laboratoare izolate',
  },
};

export const DEFAULT_SETTINGS: SettingsState = {
  rotationStrategy: 'failover',
  providers: [
    {
      id: 'anthropic',
      name: 'Anthropic',
      model: 'claude-sonnet-4',
      availableModels: ['claude-sonnet-4', 'claude-opus-4', 'claude-haiku-3.5'],
      runtimeSource: 'Server secret · ANTHROPIC_REF',
      timeoutSec: 45,
      enabled: true,
      roleLabel: 'Primary Planner',
    },
    {
      id: 'openai',
      name: 'OpenAI',
      model: 'gpt-4.1',
      availableModels: ['gpt-4.1', 'gpt-4.1-mini', 'o4-mini'],
      runtimeSource: 'Server secret · OPENAI_REF',
      timeoutSec: 40,
      enabled: true,
      roleLabel: 'Failover Secondary',
    },
    {
      id: 'ollama',
      name: 'Ollama',
      model: 'qwen2.5-coder:14b',
      availableModels: ['qwen2.5-coder:14b', 'llama3.3:8b', 'deepseek-r1:14b'],
      runtimeSource: 'Local daemon · 127.0.0.1:11434',
      timeoutSec: 60,
      enabled: true,
      roleLabel: 'Air-Gapped Fallback',
    },
  ],
  taskBudgetTokens: 180000,
  intentBudgetTurns: 14,
  noiseMode: 'balanced',
  untrustedOutputBoundary: true,
  sandboxEnforcement: true,
  encryptionAtRest: true,
};
