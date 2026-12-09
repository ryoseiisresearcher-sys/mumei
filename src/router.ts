import { useSyncExternalStore } from 'react'

// 画面の切り替えは URL の # 以降で行う（GitHub Pages で再読み込みしても 404 にならないため）。
// 例：#/  #/memo/<id>  #/abstract/<id>,<id>  #/structure/<id>,<id>  #/seeds  #/map  #/settings

export type Route =
  | { name: 'home' }
  | { name: 'memo'; id: string }
  | { name: 'abstract'; ids: string[] }
  | { name: 'structure'; ids: string[] }
  | { name: 'seeds' }
  | { name: 'map' }
  | { name: 'settings' }
  | { name: 'notFound' }

const NOT_FOUND: Route = { name: 'notFound' }

function decodeIds(segment: string): string[] | null {
  try {
    const ids = segment.split(',').map(decodeURIComponent)
    return ids.every((id) => id !== '') ? ids : null
  } catch {
    return null
  }
}

function encodeIds(ids: readonly string[]): string {
  return ids.map(encodeURIComponent).join(',')
}

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '')
  if (path === '' || path === '/') return { name: 'home' }
  const parts = path.replace(/^\//, '').split('/')
  if (parts.length === 1) {
    if (parts[0] === 'seeds') return { name: 'seeds' }
    if (parts[0] === 'map') return { name: 'map' }
    if (parts[0] === 'settings') return { name: 'settings' }
    // 選ばずに開いた抽象化・構造化の画面（あとからメモを足す）
    if (parts[0] === 'abstract') return { name: 'abstract', ids: [] }
    if (parts[0] === 'structure') return { name: 'structure', ids: [] }
  }
  if (parts.length === 2 && parts[1] !== '') {
    const [head, segment] = parts
    if (head === 'memo') {
      const ids = decodeIds(segment)
      return ids && ids.length === 1 && !segment.includes(',') ? { name: 'memo', id: ids[0] } : NOT_FOUND
    }
    if (head === 'abstract' || head === 'structure') {
      const ids = decodeIds(segment)
      return ids ? { name: head, ids } : NOT_FOUND
    }
  }
  return NOT_FOUND
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case 'home':
    case 'notFound':
      return '#/'
    case 'memo':
      return `#/memo/${encodeURIComponent(route.id)}`
    case 'abstract':
    case 'structure':
      return route.ids.length === 0
        ? `#/${route.name}`
        : `#/${route.name}/${encodeIds(route.ids)}`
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
