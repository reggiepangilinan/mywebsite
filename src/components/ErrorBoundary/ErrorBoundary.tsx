'use client'

import { Component, ReactNode } from 'react'
import styles from './ErrorBoundary.module.css'

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
}

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: unknown) => void
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: unknown) {
    console.error('Error caught by boundary:', error, errorInfo)
    this.props.onError?.(error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className={styles.container} role="alert">
            <p className={styles.eyebrow}>Unexpected Error</p>
            <h2 className={styles.title}>Something broke on my end.</h2>
            <p className={styles.message}>
              Sorry about that — this section ran into an unexpected error. Try
              reloading it below.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className={styles.retryButton}
            >
              Try Again
            </button>
          </div>
        )
      )
    }

    return this.props.children
  }
}
