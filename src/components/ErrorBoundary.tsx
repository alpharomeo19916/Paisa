import React from 'react';
import { AlertTriangle, LogIn, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onRecover?: () => Promise<void> | void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
  recovering: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
      recovering: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let rawMessage = error?.message || 'An unexpected error occurred.';
    let isQuotaError = false;
    try {
      const parsed = JSON.parse(rawMessage) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        rawMessage = parsed.error;
      }
    } catch {
      // Plain error message
    }
    if (rawMessage.toLowerCase().includes('quota exceeded')) {
      isQuotaError = true;
    }
    return {
      hasError: true,
      message: rawMessage,
      isQuotaError,
      recovering: false,
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  private handleRecover = async () => {
    this.setState({ recovering: true });
    try {
      await this.props.onRecover?.();
    } finally {
      this.setState({
        hasError: false,
        message: '',
        isQuotaError: false,
        recovering: false,
      });
    }
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 py-10 dark:bg-[#0B0F17]">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-[#121824]">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                Something went wrong
              </h1>
            </div>
            <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {this.state.isQuotaError
                ? 'Daily database quota exceeded. Your quota will reset tomorrow, or you can continue using local storage.'
                : this.state.message}
            </p>
            <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {this.props.onRecover ? (
                <Button
                  variant="primary"
                  disabled={this.state.recovering}
                  onClick={() => void this.handleRecover()}
                  className="flex-1"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{this.state.recovering ? 'Returning...' : 'Back to login'}</span>
                </Button>
              ) : null}
              <Button
                variant={this.props.onRecover ? 'secondary' : 'primary'}
                onClick={() => window.location.reload()}
                className="flex-1"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reload app
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
