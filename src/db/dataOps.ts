// まとめて取り込む・サンプル・書き出し用の読み出し・復元・全削除（docs/spec.md F2, F9）

import type { Backup } from '../data/backup'
import { SAMPLE_LINKS, SAMPLE_MEMOS } from '../data/sample'
import { db } from './db'
import { buildMemo } from './memos'
import type { Link, Memo } from './types'

/** テキストをまとめてメモにする。並び順を保つため、作成日時を1ミリ秒ずつずらす（先頭がいちばん古い） */
export async function importTexts(texts: readonly string[]): Promise<Memo[]> {
  const base = Date.now() - texts.length
  const memos = texts.map((text, i) => buildMemo(text, { source: 'imported', at: new Date(base + i) }))
  await db.memos.bulkAdd(memos)
  return memos
}

export async function countSampleMemos(): Promise<number> {
  return db.memos.where('source').equals('sample').count()
}

/** サンプルを入れる。すでに入っていれば何もしない（false を返す） */
export async function insertSample(now = new Date()): Promise<boolean> {
  return db.transaction('rw', db.memos, db.links, async () => {
    if ((await db.memos.where('source').equals('sample').count()) > 0) return false
    // 自分で書くメモより古く見えるよう、少し前の日時にする
    const base = now.getTime() - SAMPLE_MEMOS.length * 60_000
    const idByKey = new Map<string, string>()
    const memos = SAMPLE_MEMOS.map((s, i) => {
      const memo = buildMemo(s.text, {
        kind: s.kind,
        source: 'sample',
        seed: s.seed,
        at: new Date(base + i * 60_000),
      })
      idByKey.set(s.key, memo.id)
      return memo
    })
    const links: Link[] = SAMPLE_LINKS.map((l) => ({
      id: crypto.randomUUID(),
      fromId: idByKey.get(l.from)!,
      toId: idByKey.get(l.to)!,
      type: l.type,
      reason: l.reason ?? '',
      status: 'accepted',
      createdAt: now.toISOString(),
    }))
    await db.memos.bulkAdd(memos)
    await db.links.bulkAdd(links)
    return true
  })
}

/** サンプルのメモだけを消す。サンプルに関わる線（自分のメモとの線も）も消す */
export async function removeSample(): Promise<number> {
  return db.transaction('rw', db.memos, db.links, async () => {
    const ids = (await db.memos.where('source').equals('sample').primaryKeys()) as string[]
    if (ids.length === 0) return 0
    await db.links.where('fromId').anyOf(ids).delete()
    await db.links.where('toId').anyOf(ids).delete()
    await db.memos.bulkDelete(ids)
    return ids.length
  })
}

export async function readAll(): Promise<{ memos: Memo[]; links: Link[] }> {
  return db.transaction('r', db.memos, db.links, async () => ({
    memos: await db.memos.toArray(),
    links: await db.links.toArray(),
  }))
}

/** バックアップで今のデータを置き換える */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', db.memos, db.links, async () => {
    await db.links.clear()
    await db.memos.clear()
    await db.memos.bulkAdd(backup.memos)
    await db.links.bulkAdd(backup.links)
  })
}

export async function deleteAll(): Promise<void> {
  await db.transaction('rw', db.memos, db.links, async () => {
    await db.links.clear()
    await db.memos.clear()
  })
}
