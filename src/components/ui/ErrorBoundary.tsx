import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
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
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[#090b10] px-6 text-[#f2f0ec]">
          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#111520] p-8">
            <p className="text-xs font-medium tracking-wider text-[#d4a853]">Recovery Notice</p>
            <h2 className="mt-2 font-display text-3xl font-semibold">
              Scene Interrupted
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#a8afbd]">
              {this.state.errorMessage}
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="rounded-lg bg-[#d4a853] px-4 py-2 text-sm font-semibold text-[#090b10] transition-colors hover:bg-[#e5be6d] whitespace-nowrap"
              >
                Reload Scene
              </button>
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-[#f2f0ec] transition-colors hover:bg-white/5 whitespace-nowrap"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
