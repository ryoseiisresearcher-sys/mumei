import { useSyncExternalStore } from 'react'

// 画面の切り替えは URL の # 以降で行う（GitHub Pages で再読み込みしても 404 にならないため）。
// 例：#/  #/memo/<id>  #/seeds  #/map  #/settings

export type Route =
  | { name: 'home' }
  | { name: 'memo'; id: string }
  | { name: 'seeds' }
  | { name: 'map' }
  | { name: 'settings' }
  | { name: 'notFound' }

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '')
  if (path === '' || path === '/') return { name: 'home' }
  const parts = path.replace(/^\//, '').split('/')
  if (parts.length === 1) {
    if (parts[0] === 'seeds') return { name: 'seeds' }
    if (parts[0] === 'map') return { name: 'map' }
    if (parts[0] === 'settings') return { name: 'settings' }
  }
  if (parts.length === 2 && parts[0] === 'memo' && parts[1] !== '') {
    try {
      return { name: 'memo', id: decodeURIComponent(parts[1]) }
    } catch {
      return { name: 'notFound' }
    }
  }
  return { name: 'notFound' }
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case 'home':
    case 'notFound':
      return '#/'
    case 'memo':
      return `#/memo/${encodeURIComponent(route.id)}`
    case 'seeds':
      return '#/seeds'
    case 'map':
      return '#/map'
    case 'settings':
      return '#/settings'
  }
}

export function navigate(route: Route): void {
  window.location.hash = hrefFor(route)
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function getHash(): string {
  return window.location.hash
}

/** いまの画面。# が変わると再描画される */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getHash)
  return parseHash(hash)
}
