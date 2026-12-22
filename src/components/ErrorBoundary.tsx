import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div
          role="alert"
          className="container mx-auto px-4 py-12 max-w-xl text-center space-y-4"
        >
          <h1 className="text-xl font-bold text-gray-900">
            This view could not be loaded
          </h1>
          <p className="text-sm text-gray-700">
            Check your connection or reload the page. Cached emergency hotlines
            and barangay pages remain available offline.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
