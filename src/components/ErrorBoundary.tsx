import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    console.error('Unhandled React Error in WhatIf Application:', error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    try {
      window.location.reload();
    } catch {
      // ignore
    }
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="error-boundary-screen" role="alert">
          <div className="error-boundary-card">
            <div className="error-boundary-icon" aria-hidden="true">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h2 className="error-boundary-title">WhatIf Simulation Error</h2>
            <p className="error-boundary-desc">
              An unexpected render error occurred in the simulation interface. Your simulation state has been preserved.
            </p>
            {this.state.error && (
              <div className="error-boundary-details">
                <span className="error-badge">RUNTIME_RENDER_EXCEPTION</span>
                <code className="error-code-msg">{this.state.error.message || 'Unknown error'}</code>
              </div>
            )}
            <div className="error-boundary-actions">
              <button className="btn-error-reload" onClick={this.handleReset}>
                Reload Application
              </button>
              <button
                className="btn-error-secondary"
                onClick={() => {
                  const confirmed = window.confirm(
                    'Reset all saved simulation scenarios and reload?\n\n' +
                    'Warning: This action will permanently remove all custom saved scenarios and snapshots from browser local storage, restoring original defaults.'
                  );
                  if (confirmed) {
                    try {
                      localStorage.removeItem('whatif_scenarios_v1');
                      window.location.reload();
                    } catch {
                      // ignore
                    }
                  }
                }}
              >
                Reset Stored State &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
