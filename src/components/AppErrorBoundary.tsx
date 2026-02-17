import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean; error?: Error }

/**
 * On crash (e.g. mobile-only JS error), show static SEO content again instead of blank page.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AppErrorBoundary', error, info.componentStack)
    document.body.classList.remove('js-loaded')
  }

  render() {
    if (this.state.hasError) {
      const isDev = import.meta.env?.DEV ?? false
      return (
        <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'system-ui, sans-serif', color: '#333', maxWidth: '400px', margin: '0 auto' }}>
          <p style={{ marginBottom: '1rem' }}>Une erreur s&apos;est produite.</p>
          {isDev && this.state.error && (
            <pre style={{ textAlign: 'left', fontSize: '0.75rem', overflow: 'auto', marginBottom: '1rem', color: '#c00' }}>
              {this.state.error.message}
            </pre>
          )}
          <a href="/" style={{ color: '#ff6b35', fontWeight: 600 }}>Recharger la page</a>
        </div>
      )
    }
    return this.props.children
  }
}
