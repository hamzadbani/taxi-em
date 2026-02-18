import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean }

/**
 * Catches React render errors so users see a message + reload instead of a white screen (e.g. on iPhone).
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AppErrorBoundary', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'system-ui, sans-serif', color: '#333', maxWidth: '400px', margin: '0 auto' }}>
          <p style={{ marginBottom: '1rem' }}>Une erreur s&apos;est produite.</p>
          <a href="/" style={{ color: '#ff6b35', fontWeight: 600 }}>Recharger la page</a>
        </div>
      )
    }
    return this.props.children
  }
}
