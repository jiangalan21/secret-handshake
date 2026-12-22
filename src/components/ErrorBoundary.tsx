import { Component, type ReactNode } from 'react'
import { initialState } from '../state'
import { save } from '../storage'

/** Last resort: a crash shows a way forward instead of a blank page or a stack trace. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false }

  static getDerivedStateFromError() {
    return { crashed: true }
  }

  render() {
    if (!this.state.crashed) return this.props.children
    return (
      <div className="crash" role="alert">
        <h1>This page ran into a problem</h1>
        <p>Your application isn't affected. Reload to pick up where you left off.</p>
        <div className="actions">
          <button className="dark" onClick={() => location.reload()}>Reload</button>
          <button className="plain" onClick={() => { save(initialState); location.reload() }}>Reset demo</button>
        </div>
      </div>
    )
  }
}
