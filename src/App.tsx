import { useEffect } from 'react'
import { APP_NAME } from './config'

function App() {
  useEffect(() => {
    document.title = APP_NAME
  }, [])

  return (
    <main className="app">
      <h1>{APP_NAME}</h1>
      <p>アイディアから制作のハードルを低く。</p>
      <p className="muted">準備中です。</p>
    </main>
  )
}

export default App
