import { Component, type ErrorInfo, type ReactNode } from 'react';
import { SweetyIcon } from './SweetyLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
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
      errorMessage: error instanceof Error && error.message ? error.message : 'Unexpected render error.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Sweety application render error:', error, errorInfo);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-[#F5F8F6] dark:bg-[#0B1512] text-[#142D27] dark:text-[#EAF4F0] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2EAE6] dark:border-[#20342D] bg-white dark:bg-[#111E1A] p-6 sm:p-8 shadow-sm space-y-4 text-center">
            <div className="flex justify-center">
              <SweetyIcon className="h-10 w-10" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-semibold text-[#142D27] dark:text-[#EAF4F0]">
                Something interrupted Sweety
              </h1>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                A display error occurred while rendering this view. Reloading usually restores your
                session cleanly.
              </p>
              {this.state.errorMessage && (
                <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#DC2626]/15 border border-[#FECACA] dark:border-[#DC2626]/30 rounded-lg px-3 py-2 mt-2 break-words">
                  {this.state.errorMessage}
                </p>
              )}
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="h-10 inline-flex items-center justify-center rounded-xl bg-[#059669] px-4 text-sm font-medium text-white hover:bg-[#047857]"
              >
                Reload Sweety
              </button>
              <a
                href="/login"
                className="h-10 inline-flex items-center justify-center rounded-xl border border-[#D6E2DC] dark:border-[#2B453C] px-4 text-sm font-medium text-[#142D27] dark:text-[#EAF4F0] hover:bg-[#F5F8F6] dark:hover:bg-[#162621]"
              >
                Go to sign in
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
