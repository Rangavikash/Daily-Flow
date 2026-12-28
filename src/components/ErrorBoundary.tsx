import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'An unexpected error interrupted this screen.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && parsed.error) {
        readable = parsed.error.includes('Missing or insufficient permissions')
          ? 'Your account does not have permission for that database action. Check that you are signed in with a verified Google account.'
          : parsed.error;
      }
    } catch {
      if (error.message && error.message.length < 220) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application error:', error, info);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen dailyflow-backdrop flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#0b1120] border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 text-rose-400 mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-lg font-semibold text-slate-100">Something interrupted the view</h1>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white dailyflow-gradient-btn rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
