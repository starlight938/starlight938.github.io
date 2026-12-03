import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#090c18] px-6 text-center text-[#f5efe6]">
          <h1 className="font-serif text-3xl font-semibold text-amber-100">
            Something interrupted the starlight
          </h1>
          <p className="mt-3 max-w-md font-sans text-sm text-stone-300">
            We encountered an error while loading or saving your proposal data.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-lg bg-amber-400 px-5 py-2.5 font-sans text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300"
          >
            Reload experience
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
