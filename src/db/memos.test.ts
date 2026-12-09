import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from './db'
import {
  countAcceptedLinks,
  createMemo,
  deleteMemo,
  EmptyMemoError,
  getMemo,
  listMemos,
  MemoNotFoundError,
  updateMemoText,
} from './memos'
import type { Link } from './types'

function link(partial: Partial<Link> & Pick<Link, 'fromId' | 'toId'>): Link {
  return {
    id: crypto.randomUUID(),
    type: 'related',
    reason: '',
    status: 'accepted',
    createdAt: new Date().toISOString(),
    ...partial,
  }
}

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('createMemo', () => {
  it('前後の空白を取り除いて保存し、既定は「手で書いた普通のメモ」', async () => {
    const memo = await createMemo('  なぜ寮の朝ごはんは残されやすい？ \n')
    expect(memo.text).toBe('なぜ寮の朝ごはんは残されやすい？')
    expect(memo.kind).toBe('memo')
    expect(memo.source).toBe('typed')
    expect(memo.createdAt).toBe(memo.updatedAt)
    expect(await getMemo(memo.id)).toEqual(memo)
  })

  it('種類と出どころを指定できる', async () => {
    const memo = await createMemo('問い', { kind: 'question', source: 'sample' })
    expect(memo.kind).toBe('question')
    expect(memo.source).toBe('sample')
  })

  it('空・空白だけのメモは保存できない', async () => {
    await expect(createMemo('')).rejects.toBeInstanceOf(EmptyMemoError)
    await expect(createMemo('  \n\t ')).rejects.toBeInstanceOf(EmptyMemoError)
    expect(await db.memos.count()).toBe(0)
  })
})

describe('updateMemoText', () => {
  it('本文と更新日時だけが変わる', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-10T09:00:00Z'))
    const memo = await createMemo('はじめの文')
    vi.setSystemTime(new Date('2026-12-10T10:00:00Z'))

    const updated = await updateMemoText(memo.id, ' 直した文 ')

    expect(updated.text).toBe('直した文')
    expect(updated.createdAt).toBe('2026-12-10T09:00:00.000Z')
    expect(updated.updatedAt).toBe('2026-12-10T10:00:00.000Z')
    expect(await getMemo(memo.id)).toEqual(updated)
  })

  it('空にはできない（元の本文が残る）', async () => {
    const memo = await createMemo('残る')
    await expect(updateMemoText(memo.id, '   ')).rejects.toBeInstanceOf(EmptyMemoError)
    expect((await getMemo(memo.id))?.text).toBe('残る')
  })

  it('ないメモは更新できない', async () => {
    await expect(updateMemoText('no-such-id', '文')).rejects.toBeInstanceOf(MemoNotFoundError)
  })
})

describe('deleteMemo', () => {
  it('メモと、そのメモに関わる線（却下も含む）を消し、ほかの線は残す', async () => {
    const a = await createMemo('A')
    const b = await createMemo('B')
    const c = await createMemo('C')
    const ab = link({ fromId: a.id, toId: b.id })
    const ca = link({ fromId: c.id, toId: a.id, type: 'concretize' })
    const rejected = link({ fromId: a.id, toId: c.id, status: 'rejected' })
    const bc = link({ fromId: b.id, toId: c.id })
    await db.links.bulkAdd([ab, ca, rejected, bc])

    await deleteMemo(a.id)

    expect(await getMemo(a.id)).toBeNull()
    expect(await db.memos.count()).toBe(2)
    expect(await db.links.toArray()).toEqual([bc])
  })
})

describe('listMemos', () => {
  it('新しい順に並ぶ', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-10T09:00:00Z'))
    const first = await createMemo('1つ目')
    vi.setSystemTime(new Date('2026-12-10T09:05:00Z'))
    const second = await createMemo('2つ目')
    vi.setSystemTime(new Date('2026-12-10T09:10:00Z'))
    const third = await createMemo('3つ目')

    expect((await listMemos()).map((m) => m.id)).toEqual([third.id, second.id, first.id])
  })
})

describe('countAcceptedLinks', () => {
  it('採用済みの線だけを、両端のメモそれぞれに数える', async () => {
    const a = await createMemo('A')
    const b = await createMemo('B')
    const c = await createMemo('C')
    await db.links.bulkAdd([
      link({ fromId: a.id, toId: b.id }),
      link({ fromId: a.id, toId: c.id }),
      link({ fromId: b.id, toId: c.id, status: 'rejected' }),
    ])

    const counts = await countAcceptedLinks()
    expect(counts.get(a.id)).toBe(2)
    expect(counts.get(b.id)).toBe(1)
    expect(counts.get(c.id)).toBe(1)
  })
})
