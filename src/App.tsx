import { lazy, Suspense, useEffect } from 'react'
import { BottomNav } from './components/BottomNav'
import { Onboarding } from './components/Onboarding'
import { APP_NAME } from './config'
import { useOnboardingOpen } from './onboarding'
import { AbstractPage } from './pages/AbstractPage'
import { HomePage } from './pages/HomePage'
import { MemoDetailPage } from './pages/MemoDetailPage'
import { SeedsPage } from './pages/SeedsPage'
import { SettingsPage } from './pages/SettingsPage'
import { StructurePage } from './pages/StructurePage'
import { hrefFor, useRoute, type Route } from './router'

// マップのライブラリ（Cytoscape.js）は大きいので、マップを開いたときだけ読み込む
const MapPage = lazy(() => import('./pages/MapPage'))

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
      return (
        <Suspense fallback={<p className="muted">マップを読み込み中…</p>}>
          <MapPage />
        </Suspense>
      )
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
  const onboardingOpen = useOnboardingOpen()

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
      <div className="layout-body" inert={onboardingOpen}>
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
      {onboardingOpen && <Onboarding />}
    </div>
  )
}

export default App
