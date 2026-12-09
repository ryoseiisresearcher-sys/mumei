import { useEffect } from 'react'
import { BottomNav } from './components/BottomNav'
import { APP_NAME } from './config'
import { AbstractPage } from './pages/AbstractPage'
import { HomePage } from './pages/HomePage'
import { MemoDetailPage } from './pages/MemoDetailPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { SeedsPage } from './pages/SeedsPage'
import { SettingsPage } from './pages/SettingsPage'
import { StructurePage } from './pages/StructurePage'
import { hrefFor, useRoute, type Route } from './router'

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case 'home':
      return <HomePage />
    case 'memo':
      return <MemoDetailPage key={route.id} id={route.id} />
    case 'abstract':
      return <AbstractPage key={hrefFor(route)} initialIds={route.ids} />
    case 'structure':
      return <StructurePage key={hrefFor(route)} initialIds={route.ids} />
    case 'seeds':
      return <SeedsPage />
    case 'map':
      return <PlaceholderPage title="つながりマップ" />
    case 'settings':
      return <SettingsPage />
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
