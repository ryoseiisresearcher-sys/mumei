import { hrefFor, type Route } from '../router'

const ITEMS: { route: Route; label: string }[] = [
  { route: { name: 'home' }, label: 'ホーム' },
  { route: { name: 'seeds' }, label: '作品のタネ' },
  { route: { name: 'map' }, label: 'マップ' },
  { route: { name: 'settings' }, label: '設定' },
]

function isActive(item: Route, current: Route): boolean {
  if (item.name === 'home') return current.name === 'home' || current.name === 'memo'
  return item.name === current.name
}

export function BottomNav({ current }: { current: Route }) {
  return (
    <nav className="bottom-nav" aria-label="メインメニュー">
      <ul>
        {ITEMS.map((item) => (
          <li key={item.route.name}>
            <a
              href={hrefFor(item.route)}
              aria-current={isActive(item.route, current) ? 'page' : undefined}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
