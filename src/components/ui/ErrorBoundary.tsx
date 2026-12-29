import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  moduleName?: string;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || null,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(
      `[SSociety ErrorBoundary${this.props.moduleName ? ` · ${this.props.moduleName}` : ''}]`,
      error,
      errorInfo,
    );
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  public render() {
    if (this.state.hasError) {
      const title = this.props.fallbackTitle ?? 'Componentă indisponibilă temporar';
      const moduleLabel = this.props.moduleName ?? 'Modul critic';

      return (
        <div
          role="alert"
          className="m-4 flex min-h-[260px] flex-col items-center justify-center gap-4 rounded-xl border border-red-500/40 bg-slate-900/80 p-8 text-center shadow-md shadow-red-500/15 backdrop-blur-md"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-red-500/45 bg-scope-out-soft/50 text-scope-out-text shadow-md shadow-red-500/20">
            <ShieldAlert className="h-6 w-6" strokeWidth={1.8} />
          </span>

          <div className="max-w-md space-y-1.5">
            <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-scope-out-text">
              {moduleLabel}
            </p>
            <h2 className="font-display text-lg font-semibold text-ink-primary">{title}</h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              A apărut o eroare neașteptată în acest modul, însă restul consolei SSociety funcționează normal.
            </p>
            {this.state.errorMessage && (
              <p className="mt-2 rounded-md border border-slate-700/60 bg-canvas/80 px-3 py-2 font-mono text-[11px] text-ink-muted break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border-strong bg-surface-elevated px-4 text-xs font-medium text-ink-primary transition-all duration-200 hover:border-blue-500/45 hover:bg-surface-hover hover:shadow-md hover:shadow-blue-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ai"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reîncearcă modulul</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
