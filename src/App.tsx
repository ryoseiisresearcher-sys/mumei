import { useEffect } from 'react'
import { BottomNav } from './components/BottomNav'
import { APP_NAME } from './config'
import { HomePage } from './pages/HomePage'
import { MemoDetailPage } from './pages/MemoDetailPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { hrefFor, useRoute, type Route } from './router'

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case 'home':
      return <HomePage />
    case 'memo':
      return <MemoDetailPage key={route.id} id={route.id} />
    case 'seeds':
      return <PlaceholderPage title="作品のタネ" />
    case 'map':
      return <PlaceholderPage title="つながりマップ" />
    case 'settings':
      return <PlaceholderPage title="設定" />
    case 'notFound':
      return (
        <>
          <h1>ページが見つかりません</h1>
          <p>
            <a href={hrefFor({ name: 'home' })}>ホームにもどる</a>
          </p>
        </>
      )
  }
}

function App() {
  const route = useRoute()

  useEffect(() => {
    document.title = APP_NAME
  }, [])

  // 画面が変わったら一番上から表示する
  const routeKey = hrefFor(route)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [routeKey])

  return (
    <div className="layout">
      <header className="app-header">
        <a className="app-title" href={hrefFor({ name: 'home' })}>
          {APP_NAME}
        </a>
      </header>
      <main className="app-main">
        <Page route={route} />
      </main>
      <BottomNav current={route} />
    </div>
  )
}

export default App
