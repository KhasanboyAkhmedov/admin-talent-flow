import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from '../ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Unhandled error:', error, info);
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-[60vh] grid place-items-center px-6">
          <div className="text-center max-w-md">
            <div className="h-14 w-14 mx-auto rounded-2xl bg-[var(--color-danger-soft)] grid place-items-center mb-4">
              <AlertTriangle className="h-6 w-6 text-[var(--color-danger-fg)]" />
            </div>
            <h2 className="font-display text-xl text-[var(--color-fg)]">Something went wrong</h2>
            <p className="text-sm text-[var(--color-fg-muted)] mt-1">
              {this.state.error.message || 'An unexpected error occurred.'}
            </p>
            <Button
              className="mt-4"
              onClick={this.reset}
              leftIcon={<RotateCw className="h-4 w-4" />}
            >
              Try again
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
