import React from 'react'

export class ErrorBoundary extends React.Component<React.PropsWithChildren, { failed: boolean; errMsg: string }> {
  state = { failed: false, errMsg: '' }
  static getDerivedStateFromError(err: Error) { return { failed: true, errMsg: err?.message || 'Unknown error' } }
  render() {
    if (this.state.failed) return <main className="error-fallback" role="alert"><h1>Something went wrong</h1><p>This view could not be displayed. Reload the page to try again.</p>{this.state.errMsg && <p style={{ fontSize: 12, opacity: 0.7 }}>{this.state.errMsg}</p>}<button className="primary" onClick={() => window.location.reload()}>Reload page</button></main>
    return this.props.children
  }
}
