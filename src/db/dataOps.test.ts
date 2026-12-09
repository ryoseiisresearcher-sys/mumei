import { beforeEach, describe, expect, it } from 'vitest'
import { parseBackup, toBackup } from '../data/backup'
import { SAMPLE_LINKS, SAMPLE_MEMOS } from '../data/sample'
import {
  countSampleMemos,
  deleteAll,
  importTexts,
  insertSample,
  readAll,
  removeSample,
  restoreBackup,
} from './dataOps'
import { db } from './db'
import { acceptRelated } from './links'
import { createMemo, listMemos } from './memos'

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
})

describe('importTexts', () => {
  it('取り込んだメモは「取り込み」になり、先頭がいちばん古い', async () => {
    await importTexts(['1つ目', '2つ目', '3つ目'])
    const memos = await listMemos()
    expect(memos.map((m) => m.text)).toEqual(['3つ目', '2つ目', '1つ目'])
    expect(memos.every((m) => m.source === 'imported' && m.kind === 'memo')).toBe(true)
  })
})

describe('サンプル', () => {
  it('入れると、サンプルのメモと線がすべて入る（線は正しいメモを指す）', async () => {
    expect(await insertSample()).toBe(true)
    const { memos, links } = await readAll()
    expect(memos).toHaveLength(SAMPLE_MEMOS.length)
    expect(links).toHaveLength(SAMPLE_LINKS.length)
    expect(await countSampleMemos()).toBe(SAMPLE_MEMOS.length)
    const ids = new Set(memos.map((m) => m.id))
    for (const l of links) {
      expect(ids.has(l.fromId) && ids.has(l.toId)).toBe(true)
    }
    const seed = memos.find((m) => m.kind === 'seed')
    expect(seed?.seed?.firstStep).toBeTruthy()
  })

  it('二重には入らない', async () => {
    await insertSample()
    expect(await insertSample()).toBe(false)
    expect(await db.memos.count()).toBe(SAMPLE_MEMOS.length)
  })

  it('「サンプルだけ消す」で、自分のメモは残り、サンプルに関わる線は消える', async () => {
    const mine = await createMemo('自分のメモ')
    const other = await createMemo('自分のメモ2')
    await insertSample()
    const sampleMemo = (await db.memos.where('source').equals('sample').first())!
    await acceptRelated(mine.id, sampleMemo.id)
    await acceptRelated(mine.id, other.id)

    expect(await removeSample()).toBe(SAMPLE_MEMOS.length)

    const { memos, links } = await readAll()
    expect(memos.map((m) => m.text).sort()).toEqual(['自分のメモ', '自分のメモ2'])
    expect(links).toHaveLength(1)
    expect(await removeSample()).toBe(0)
  })
})

describe('書き出し → 復元', () => {
  it('書き出したものを復元すると、同じデータに戻る（今のデータは置き換わる）', async () => {
    await insertSample()
    await createMemo('自分のメモ')
    const before = await readAll()
    const json = JSON.stringify(toBackup(before.memos, before.links))

    await deleteAll()
    await createMemo('復元前にあったメモ')
    await restoreBackup(parseBackup(json))

    const after = await readAll()
    const byId = <T extends { id: string }>(xs: T[]) => [...xs].sort((a, b) => a.id.localeCompare(b.id))
    expect(byId(after.memos)).toEqual(byId(before.memos))
    expect(byId(after.links)).toEqual(byId(before.links))
  })
})

describe('deleteAll', () => {
  it('メモも線もすべて消える', async () => {
    await insertSample()
    await deleteAll()
    expect(await db.memos.count()).toBe(0)
    expect(await db.links.count()).toBe(0)
  })
})
