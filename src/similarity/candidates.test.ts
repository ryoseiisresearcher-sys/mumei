import { describe, expect, it } from 'vitest'
import type { Link, Memo } from '../db/types'
import { excludedPartners, findCandidates } from './candidates'
import { buildVectors } from './tfidf'

function memo(id: string, text: string): Memo {
  return {
    id,
    text,
    kind: 'memo',
    source: 'typed',
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
  }
}

function link(partial: Partial<Link> & Pick<Link, 'fromId' | 'toId'>): Link {
  return {
    id: `${partial.fromId}-${partial.toId}`,
    type: 'related',
    reason: '',
    status: 'accepted',
    createdAt: '2026-12-10T00:00:00.000Z',
    ...partial,
  }
}

const memos = [
  memo('t', 'なぜ寮の朝ごはんは残されやすい？'),
  memo('a', '寮の朝ごはんを残さず食べるには'),
  memo('b', '朝ごはんを食べない人が多い理由'),
  memo('c', '寮の夕ごはんはおいしい'),
  memo('d', '数学の宿題が終わらない'),
  memo('e', '！！！'),
]
const vectors = buildVectors(memos)

describe('findCandidates', () => {
  it('しきい値以上のものを類似度の高い順に返し、自分自身と関係ないメモは出さない', () => {
    const result = findCandidates('t', memos, vectors, [], { threshold: 0.1 })
    const ids = result.map((c) => c.memo.id)
    expect(ids).not.toContain('t')
    expect(ids).not.toContain('d')
    expect(ids[0]).toBe('a')
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].score).toBeGreaterThanOrEqual(result[i].score)
    }
    for (const c of result) expect(c.score).toBeGreaterThanOrEqual(0.1)
  })

  it('件数の上限を守る', () => {
    expect(findCandidates('t', memos, vectors, [], { threshold: 0, limit: 2 })).toHaveLength(2)
  })

  it('しきい値を上げると候補が減る', () => {
    const low = findCandidates('t', memos, vectors, [], { threshold: 0.05 })
    const high = findCandidates('t', memos, vectors, [], { threshold: 0.5 })
    expect(high.length).toBeLessThan(low.length)
  })

  it('採用済みの線（種類・向きを問わない）でつながっている相手は出さない', () => {
    const links = [
      link({ fromId: 'a', toId: 't', type: 'related' }),
      link({ fromId: 't', toId: 'b', type: 'concretize' }),
    ]
    const ids = findCandidates('t', memos, vectors, links, { threshold: 0 }).map((c) => c.memo.id)
    expect(ids).not.toContain('a')
    expect(ids).not.toContain('b')
    expect(ids).toContain('c')
  })

  it('「関連」で却下済みの相手は出さない', () => {
    const links = [link({ fromId: 'a', toId: 't', status: 'rejected' })]
    const ids = findCandidates('t', memos, vectors, links, { threshold: 0 }).map((c) => c.memo.id)
    expect(ids).not.toContain('a')
  })

  it('本文が記号だけのメモは、候補を出さず、候補にもならない', () => {
    expect(findCandidates('e', memos, vectors, [], { threshold: 0 })).toEqual([])
    const ids = findCandidates('t', memos, vectors, [], { threshold: 0 }).map((c) => c.memo.id)
    expect(ids).not.toContain('e')
  })

  it('ベクトルがないメモ（まだ計算していない）なら空', () => {
    expect(findCandidates('unknown', memos, vectors, [])).toEqual([])
  })
})

describe('excludedPartners', () => {
  it('関係のない線は無視する', () => {
    const links = [link({ fromId: 'a', toId: 'b' }), link({ fromId: 't', toId: 'c' })]
    expect([...excludedPartners('t', links)]).toEqual(['c'])
  })
})
