import { describe, expect, it } from 'vitest'
import type { Link, Memo } from '../db/types'
import { buildGraph, nodeLabel } from './graph'

function memo(id: string, text = id): Memo {
  return {
    id,
    text,
    kind: 'memo',
    source: 'typed',
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
  }
}

function link(id: string, fromId: string, toId: string, status: Link['status'] = 'accepted'): Link {
  return { id, fromId, toId, type: 'related', reason: '', status, createdAt: '2026-12-10T00:00:00.000Z' }
}

describe('nodeLabel', () => {
  it('1行目の先頭12文字まで。長ければ…をつける', () => {
    expect(nodeLabel('短いメモ')).toBe('短いメモ')
    expect(nodeLabel('一二三四五六七八九十一二三四')).toBe('一二三四五六七八九十一二…')
    expect(nodeLabel('1行目\n2行目')).toBe('1行目')
  })
})

describe('buildGraph', () => {
  const memos = [memo('a'), memo('b'), memo('c'), memo('d')]
  const links = [link('l1', 'a', 'b'), link('l2', 'b', 'c', 'rejected'), link('l3', 'a', 'gone')]

  it('採用済みで、両端のメモがある線だけを出す', () => {
    const g = buildGraph(memos, links, { includeIsolated: true })
    expect(g.edges.map((e) => e.id)).toEqual(['l1'])
    expect(g.nodes).toHaveLength(4)
    expect(g.hiddenCount).toBe(0)
  })

  it('つながっていないメモを隠すと、その数を数える', () => {
    const g = buildGraph(memos, links, { includeIsolated: false })
    expect(g.nodes.map((n) => n.id)).toEqual(['a', 'b'])
    expect(g.hiddenCount).toBe(2)
  })
})
