import React from 'react'

export class ErrorBoundary extends React.Component<React.PropsWithChildren, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <main className="error-fallback" role="alert"><h1>Something went wrong</h1><p>This view could not be displayed. Reload the page to try again.</p><button className="primary" onClick={() => window.location.reload()}>Reload page</button></main>
    return this.props.children
  }
}
