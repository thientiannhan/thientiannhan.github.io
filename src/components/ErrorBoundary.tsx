import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Last-resort guard: a render/runtime error anywhere in the tree must
 * never leave a blank white page. Shows a static fallback with a reload.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Portfolio render error:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          padding: '2rem',
          fontFamily: 'system-ui, sans-serif',
          background: '#ffffff',
          color: '#0e1726',
          textAlign: 'center',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 5vw, 3rem)', marginBottom: '0.75rem' }}>
            Huỳnh Thiện Nhân (Tian)
          </h1>
          <p style={{ marginBottom: '1.5rem', opacity: 0.75 }}>
            Something went wrong loading this page. Please reload.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '0.75rem 1.5rem',
              borderRadius: 999,
              border: 0,
              background: '#0A4595',
              color: '#fff',
              fontSize: '0.95rem',
              cursor: 'pointer',
            }}
          >
            Reload
          </button>
        </div>
      </main>
    );
  }
}
