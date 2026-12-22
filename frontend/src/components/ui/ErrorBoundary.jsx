import React from 'react';

/** Catches render errors so a crash shows a message instead of a blank page. */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('VeriMind render error:', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 640, margin: '4rem auto', padding: '1.5rem', color: 'inherit' }}>
        <h2>Something went wrong</h2>
        <p className="muted">{String(this.state.error?.message || this.state.error)}</p>
        <p className="muted small">
          If you use a translator or AI/grammar browser extension, try disabling it for this site.
        </p>
        <button className="btn primary" onClick={() => this.setState({ error: null })}>Try again</button>{' '}
        <button className="btn ghost" onClick={() => window.location.reload()}>Reload page</button>
      </div>
    );
  }
}
