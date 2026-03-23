import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean; error?: Error }

/**
 * Catches errors in a single section so the rest of the page keeps working.
 * Logs the error and shows a minimal fallback for that section only.
 */
export class SectionErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SectionErrorBoundary', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          style={{
            padding: '2rem 1rem',
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
            color: '#666',
            fontSize: '0.95rem',
            minHeight: '120px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-live="polite"
        >
          <p style={{ marginBottom: '0.5rem' }}>Cette section n&apos;a pas pu être chargée.</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            style={{
              padding: '0.5rem 1rem',
              color: '#d71920',
              fontWeight: 600,
              background: 'none',
              border: '1px solid #d71920',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            Réessayer
          </button>
        </section>
      )
    }
    return this.props.children
  }
}
