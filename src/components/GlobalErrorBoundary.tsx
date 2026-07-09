import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Terminal, RefreshCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-screen bg-[var(--bg)] text-[var(--text)] font-mono flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[var(--surface)] border border-[var(--border)] rounded-lg shadow-2xl pop overflow-hidden">
            <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-2 bg-[var(--surface2)]">
              <Terminal size={15} className="text-[var(--red)]" />
              <span className="text-[12px] font-semibold text-[var(--red)]">kernel panic - not syncing: fatal exception</span>
            </div>
            
            <div className="p-6">
              <div className="text-[var(--faint)] text-[11px] mb-2">$ cat /var/log/syslog | grep error</div>
              
              <div className="bg-[var(--surface2)] border border-[var(--border)] rounded p-4 mb-6 overflow-x-auto text-[11px]">
                <div className="text-[var(--red)] mb-2">{this.state.error?.toString()}</div>
                <div className="text-[var(--faint)] whitespace-pre-wrap leading-relaxed">
                  {this.state.error?.stack?.split('\n').slice(1, 6).join('\n') || "Stack trace unavailable."}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => window.location.href = '/'}
                  className="flex items-center gap-2 px-4 py-2 border border-[var(--border-soft)] rounded text-[12px] hover:bg-[var(--surface2)] transition-colors text-[var(--text)]"
                >
                  <RefreshCcw size={14} className="text-[var(--mint)]" />
                  $ systemctl restart sentinel
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
