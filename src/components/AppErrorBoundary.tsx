import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean }

/**
 * On crash (e.g. mobile-only JS error), show static SEO content again instead of blank page.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AppErrorBoundary', error, info)
    document.body.classList.remove('js-loaded')
  }

  render() {
    if (this.state.hasError) {
      return null
    }
    return this.props.children
  }
}
