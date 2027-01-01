import { useLanguage } from '../hooks/useLanguage';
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
      return <LoadError />;
    }
    return this.props.children;
  }
}

function LoadError() {
  const { copy } = useLanguage();
  return (
    <div
      role="alert"
      className="container mx-auto px-4 py-12 max-w-xl text-center space-y-4"
    >
      <h1 className="text-xl font-bold text-gray-900">
        {copy('This view could not be loaded', 'Dili maablihan kini nga panid')}
      </h1>
      <p className="text-sm text-gray-700">
        {copy(
          'Check your connection and try again.',
          'Susiha ang koneksyon ug sulayi pag-usab.'
        )}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
      >
        {copy('Reload page', 'I-reload ang panid')}
      </button>
      <a
        href="/hotlines"
        className="ml-4 inline-block font-semibold text-primary-700 underline"
      >
        {copy('Emergency hotlines', 'Mga hotline')}
      </a>
    </div>
  );
}
