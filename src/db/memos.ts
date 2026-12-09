import { db } from './db'
import type { Memo, MemoKind, MemoSource, SeedDetail } from './types'

export class EmptyMemoError extends Error {
  constructor() {
    super('メモの本文が空です')
    this.name = 'EmptyMemoError'
  }
}

export class MemoNotFoundError extends Error {
  constructor(id: string) {
    super(`メモが見つかりません: ${id}`)
    this.name = 'MemoNotFoundError'
  }
}

/** 前後の空白を取り除く。空になったら保存できない */
function normalizeText(text: string): string {
  const trimmed = text.trim()
  if (trimmed === '') throw new EmptyMemoError()
  return trimmed
}

export interface CreateMemoOptions {
  kind?: MemoKind
  source?: MemoSource
  seed?: SeedDetail
  /** 作成日時（まとめて作るときに順番をそろえるため）。省略すると今 */
  at?: Date
}

/** 保存はせず、メモの形だけ作る（ほかの処理とまとめて保存するときに使う） */
export function buildMemo(text: string, options: CreateMemoOptions = {}): Memo {
  const now = (options.at ?? new Date()).toISOString()
  const memo: Memo = {
    id: crypto.randomUUID(),
    text: normalizeText(text),
    kind: options.kind ?? 'memo',
    source: options.source ?? 'typed',
    createdAt: now,
    updatedAt: now,
  }
  if (options.seed) memo.seed = options.seed
  return memo
}

export async function createMemo(text: string, options: CreateMemoOptions = {}): Promise<Memo> {
  const memo = buildMemo(text, options)
  await db.memos.add(memo)
  return memo
}

export async function updateMemoText(id: string, text: string): Promise<Memo> {
  const newText = normalizeText(text)
  return db.transaction('rw', db.memos, async () => {
    const memo = await db.memos.get(id)
    if (!memo) throw new MemoNotFoundError(id)
    const updated: Memo = { ...memo, text: newText, updatedAt: new Date().toISOString() }
    await db.memos.put(updated)
    return updated
  })
}

/** メモを消す。そのメモに関わる線（却下も含む）もすべて消す */
export async function deleteMemo(id: string): Promise<void> {
  await db.transaction('rw', db.memos, db.links, async () => {
    await db.links.where('fromId').equals(id).delete()
    await db.links.where('toId').equals(id).delete()
    await db.memos.delete(id)
  })
}

/** 見つからなければ null */
export async function getMemo(id: string): Promise<Memo | null> {
  return (await db.memos.get(id)) ?? null
}

/** 新しい順 */
export async function listMemos(): Promise<Memo[]> {
  return db.memos.orderBy('createdAt').reverse().toArray()
}

/** メモごとの、採用済みの線の数 */
export async function countAcceptedLinks(): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  const links = await db.links.where('status').equals('accepted').toArray()
  for (const link of links) {
    counts.set(link.fromId, (counts.get(link.fromId) ?? 0) + 1)
    counts.set(link.toId, (counts.get(link.toId) ?? 0) + 1)
  }
  return counts
}
