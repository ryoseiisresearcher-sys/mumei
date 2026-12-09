import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from './db'
import { createMemo, EmptyMemoError, getMemo, listMemos, MemoNotFoundError } from './memos'
import { abstractify, concretize, createSeed, NotEnoughMemosError, updateSeed } from './operations'

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
})

const seedInput = {
  idea: '  朝ごはんの残りを見える化するアプリ  ',
  problem: ' 寮の朝ごはんが残される ',
  tech: 'スマホのカメラ',
  firstStep: '1週間、残りの量を記録する',
}

describe('concretize（具体化）', () => {
  it('1行に1つの問いを作り、元のメモ → 問い に具体化の線を張る（空の行は無視）', async () => {
    const parent = await createMemo('寮の朝ごはん')
    const children = await concretize(parent.id, ' なぜ残される？ \n\n どうすれば食べる？\n')

    expect(children.map((c) => c.text)).toEqual(['なぜ残される？', 'どうすれば食べる？'])
    expect(children.every((c) => c.kind === 'question')).toBe(true)
    const links = await db.links.toArray()
    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(link).toMatchObject({ fromId: parent.id, type: 'concretize', status: 'accepted' })
    }
    expect(new Set(links.map((l) => l.toId))).toEqual(new Set(children.map((c) => c.id)))
  })

  it('一覧（新しい順）では、あとの行ほど上に並ぶ', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-10T09:00:00Z'))
    const parent = await createMemo('元')
    vi.setSystemTime(new Date('2026-12-10T09:01:00Z'))
    await concretize(parent.id, '1つ目\n2つ目\n3つ目')
    vi.useRealTimers()
    const texts = (await listMemos()).map((m) => m.text)
    expect(texts.slice(0, 3)).toEqual(['3つ目', '2つ目', '1つ目'])
  })

  it('問いが1つもなければ何も作らない', async () => {
    const parent = await createMemo('元')
    await expect(concretize(parent.id, ' \n  \n')).rejects.toBeInstanceOf(EmptyMemoError)
    expect(await db.memos.count()).toBe(1)
  })

  it('元のメモがなければ、問いも線も作らない', async () => {
    await expect(concretize('no-such-id', '問い')).rejects.toBeInstanceOf(MemoNotFoundError)
    expect(await db.memos.count()).toBe(0)
    expect(await db.links.count()).toBe(0)
  })
})

describe('abstractify（抽象化）', () => {
  it('上位の問いを作り、選んだメモ → 上位の問い に抽象化の線を張る', async () => {
    const a = await createMemo('ノートを見返さない')
    const b = await createMemo('メモを見返さない')
    const upper = await abstractify([a.id, b.id], ' 人はなぜ書いたものを見返さないのか？ ')

    expect(upper).toMatchObject({ kind: 'abstract', text: '人はなぜ書いたものを見返さないのか？' })
    const links = await db.links.toArray()
    expect(links).toHaveLength(2)
    for (const link of links) expect(link).toMatchObject({ toId: upper.id, type: 'abstract' })
    expect(new Set(links.map((l) => l.fromId))).toEqual(new Set([a.id, b.id]))
  })

  it('同じメモを重ねて選んでも1つと数え、2つ未満ならエラー', async () => {
    const a = await createMemo('A')
    await expect(abstractify([a.id, a.id], '上位')).rejects.toBeInstanceOf(NotEnoughMemosError)
    expect(await db.memos.count()).toBe(1)
  })

  it('本文が空ならエラー', async () => {
    const a = await createMemo('A')
    const b = await createMemo('B')
    await expect(abstractify([a.id, b.id], '  ')).rejects.toBeInstanceOf(EmptyMemoError)
  })

  it('選んだメモが1つでもなければ、何も作らない', async () => {
    const a = await createMemo('A')
    await expect(abstractify([a.id, 'no-such-id'], '上位')).rejects.toBeInstanceOf(
      MemoNotFoundError,
    )
    expect(await db.memos.count()).toBe(1)
    expect(await db.links.count()).toBe(0)
  })
})

describe('createSeed（構造化）', () => {
  it('作品のタネを作り、もとのメモ → タネ に構造化の線を張る（各欄の前後の空白は除く）', async () => {
    const a = await createMemo('寮の朝ごはんは残されやすい')
    const b = await createMemo('残りを減らしたい')
    const seed = await createSeed([a.id, b.id], seedInput)

    expect(seed).toMatchObject({
      kind: 'seed',
      text: '朝ごはんの残りを見える化するアプリ',
      seed: { problem: '寮の朝ごはんが残される', tech: 'スマホのカメラ', firstStep: '1週間、残りの量を記録する' },
    })
    const links = await db.links.toArray()
    expect(links).toHaveLength(2)
    for (const link of links) expect(link).toMatchObject({ toId: seed.id, type: 'structure' })
  })

  it('もとのメモは1つでもよい。作品案が空ならエラー', async () => {
    const a = await createMemo('A')
    await expect(createSeed([a.id], { ...seedInput, idea: ' ' })).rejects.toBeInstanceOf(
      EmptyMemoError,
    )
    expect(await createSeed([a.id], { ...seedInput, problem: '', tech: '' })).toMatchObject({
      seed: { problem: '', tech: '' },
    })
  })

  it('もとのメモを選んでいなければエラー', async () => {
    await expect(createSeed([], seedInput)).rejects.toBeInstanceOf(NotEnoughMemosError)
  })
})

describe('updateSeed', () => {
  it('4つの欄と更新日時を書き換える', async () => {
    const a = await createMemo('A')
    const seed = await createSeed([a.id], seedInput)
    const updated = await updateSeed(seed.id, {
      idea: '新しい作品案',
      problem: '新しい課題',
      tech: '',
      firstStep: 'まず聞いてみる',
    })
    expect(await getMemo(seed.id)).toEqual(updated)
    expect(updated).toMatchObject({
      text: '新しい作品案',
      seed: { problem: '新しい課題', tech: '', firstStep: 'まず聞いてみる' },
    })
  })

  it('作品案を空にはできない', async () => {
    const a = await createMemo('A')
    const seed = await createSeed([a.id], seedInput)
    await expect(updateSeed(seed.id, { ...seedInput, idea: '' })).rejects.toBeInstanceOf(
      EmptyMemoError,
    )
  })
})
