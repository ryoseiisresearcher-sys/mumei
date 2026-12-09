import { describe, expect, it } from 'vitest'
import type { Link, Memo } from '../db/types'
import { BackupFormatError, parseBackup, toBackup, toMarkdown } from './backup'

const memos: Memo[] = [
  {
    id: 'm1',
    text: '寮の朝ごはん',
    kind: 'memo',
    source: 'typed',
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 's1',
    text: '残りを見える化するアプリ',
    kind: 'seed',
    seed: { problem: '食品ロス', tech: '', firstStep: '記録する' },
    source: 'sample',
    createdAt: '2026-12-10T01:00:00.000Z',
    updatedAt: '2026-12-10T01:00:00.000Z',
  },
]
const links: Link[] = [
  {
    id: 'l1',
    fromId: 'm1',
    toId: 's1',
    type: 'structure',
    reason: 'もとのメモ',
    status: 'accepted',
    createdAt: '2026-12-10T01:00:00.000Z',
  },
  {
    id: 'l2',
    fromId: 'm1',
    toId: 's1',
    type: 'related',
    reason: '',
    status: 'rejected',
    createdAt: '2026-12-10T01:00:00.000Z',
  },
]

describe('toBackup / parseBackup', () => {
  it('書き出した JSON を読むと、同じデータに戻る', () => {
    const json = JSON.stringify(toBackup(memos, links, new Date('2026-12-10T02:00:00Z')))
    const backup = parseBackup(json)
    expect(backup.memos).toEqual(memos)
    expect(backup.links).toEqual(links)
    expect(backup.exportedAt).toBe('2026-12-10T02:00:00.000Z')
  })

  function broken(mutate: (data: ReturnType<typeof toBackup>) => void): string {
    const data = structuredClone(toBackup(memos, links))
    mutate(data)
    return JSON.stringify(data)
  }

  it.each([
    ['JSON でない', 'これは JSON ではない'],
    ['別のアプリのファイル', JSON.stringify({ format: 'other', version: 1, memos: [], links: [] })],
    ['新しすぎるバージョン', broken((d) => ((d as { version: number }).version = 2))],
    ['メモの本文が空', broken((d) => (d.memos[0].text = ' '))],
    ['メモの種類がおかしい', broken((d) => ((d.memos[0] as { kind: string }).kind = 'note'))],
    ['日時がおかしい', broken((d) => (d.memos[0].createdAt = 'きのう'))],
    ['ないメモを指す線', broken((d) => (d.links[0].toId = 'missing'))],
    ['同じ id のメモ', broken((d) => (d.memos[1].id = 'm1'))],
    ['タネの欄がおかしい', broken((d) => ((d.memos[1] as { seed: unknown }).seed = { problem: 1 }))],
  ])('%s ならエラー', (_, json) => {
    expect(() => parseBackup(json)).toThrow(BackupFormatError)
  })
})

describe('toMarkdown', () => {
  const md = toMarkdown('テストアプリ', memos, links, new Date('2026-12-10T02:00:00Z'))

  it('見出しと件数（採用済みのつながりだけ数える）', () => {
    expect(md).toContain('# テストアプリ の書き出し')
    expect(md).toContain('メモ 2件／つながり 1本')
  })

  it('新しい順に並び、タネは4つの欄を書く', () => {
    expect(md.indexOf('## 残りを見える化するアプリ')).toBeLessThan(md.indexOf('## 寮の朝ごはん'))
    expect(md).toContain('**解決したい課題**：食品ロス')
    expect(md).toContain('**使えそうな技術**：（未記入）')
  })

  it('採用済みのつながりを、向きと理由つきで書く（却下は書かない）', () => {
    expect(md).toContain('- 構造化 → 「残りを見える化するアプリ」（理由：もとのメモ）')
    expect(md).toContain('- 構造化 ← 「寮の朝ごはん」（理由：もとのメモ）')
    expect(md).not.toContain('関連')
  })
})
