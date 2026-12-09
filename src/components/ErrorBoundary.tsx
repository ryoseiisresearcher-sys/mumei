import { Component, type ReactNode } from 'react'

interface State {
  error: Error | null
}

/** 保存場所（IndexedDB）が使えないときなど、思わぬエラーで真っ白にならないようにする */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="error-panel" role="alert">
          <h1>うまく表示できませんでした</h1>
          <p>
            メモを保存する場所（ブラウザの IndexedDB）が使えない可能性があります。
            プライベートブラウズを切るか、別のブラウザで開いてみてください。
          </p>
          <p className="muted">詳細：{this.state.error.message}</p>
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            再読み込みする
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
