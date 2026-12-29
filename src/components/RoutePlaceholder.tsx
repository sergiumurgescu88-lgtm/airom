import { ArrowLeft } from 'lucide-react';
import type { NavItem } from '@/src/types/navigation';

interface RoutePlaceholderProps {
  item: NavItem;
  onReturnHome: () => void;
}

export function RoutePlaceholder({ item, onReturnHome }: RoutePlaceholderProps) {
  const Icon = item.icon;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-[1200px] items-center justify-center px-4 py-12 md:px-8">
      <div className="w-full max-w-lg rounded-lg border border-border-subtle bg-surface p-8 space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface-elevated text-accent-ai-text">
            <Icon className="h-5 w-5" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted">
              {item.plannedStep} · {item.path}
            </p>
            <h1 className="font-display text-lg font-semibold text-ink-primary truncate">
              {item.label}
            </h1>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-ink-secondary">{item.summary}</p>

        <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-border-subtle">
          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-border-strong bg-surface-elevated px-4 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-hover whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Înapoi la Blueprint (Pasul 1)</span>
          </button>
          <span className="text-xs text-ink-muted">
            Pregătit pentru implementarea pas cu pas.
          </span>
        </div>
      </div>
    </div>
  );
}
