import { describe, expect, it } from 'vitest'
import { hrefFor, parseHash, type Route } from './router'

describe('parseHash', () => {
  it.each([
    ['', { name: 'home' }],
    ['#', { name: 'home' }],
    ['#/', { name: 'home' }],
    ['#/seeds', { name: 'seeds' }],
    ['#/map/', { name: 'map' }],
    ['#/settings', { name: 'settings' }],
    ['#/memo/abc-123', { name: 'memo', id: 'abc-123' }],
    ['#/memo/', { name: 'notFound' }],
    ['#/memo/a/b', { name: 'notFound' }],
    ['#/unknown', { name: 'notFound' }],
    ['#/memo/%E0%A4%A', { name: 'notFound' }],
    ['#/memo/a,b', { name: 'notFound' }],
    ['#/abstract/a,b', { name: 'abstract', ids: ['a', 'b'] }],
    ['#/abstract', { name: 'abstract', ids: [] }],
    ['#/structure/a', { name: 'structure', ids: ['a'] }],
    ['#/structure/a,,b', { name: 'notFound' }],
    ['#/structure/%E0%A4%A', { name: 'notFound' }],
  ] as [string, Route][])('%s', (hash, expected) => {
    expect(parseHash(hash)).toEqual(expected)
  })
})

describe('hrefFor', () => {
  it.each([
    { name: 'home' },
    { name: 'seeds' },
    { name: 'map' },
    { name: 'settings' },
    { name: 'memo', id: '3f2a-uuid' },
    { name: 'memo', id: 'スラッシュ/や#を含む' },
    { name: 'abstract', ids: ['a', 'b'] },
    { name: 'abstract', ids: [] },
    { name: 'structure', ids: ['カンマ,を含む', 'x'] },
  ] as Route[])('parseHash で元に戻る: %o', (route) => {
    expect(parseHash(hrefFor(route))).toEqual(route)
  })
})
