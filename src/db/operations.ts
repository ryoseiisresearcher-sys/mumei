// 3つの思考操作（docs/spec.md §6 B〜D）。どれも、新しいメモと線を1つのトランザクションでまとめて保存する
// （途中で失敗したら、どちらも保存されない）。

import { db } from './db'
import { buildMemo, EmptyMemoError, MemoNotFoundError } from './memos'
import type { Link, LinkType, Memo, SeedDetail } from './types'

export class NotEnoughMemosError extends Error {
  readonly min: number
  constructor(min: number) {
    super(`メモを${min}つ以上選んでください`)
    this.name = 'NotEnoughMemosError'
    this.min = min
  }
}

function buildLink(fromId: string, toId: string, type: LinkType): Link {
  return {
    id: crypto.randomUUID(),
    fromId,
    toId,
    type,
    reason: '',
    status: 'accepted',
    createdAt: new Date().toISOString(),
  }
}

async function ensureMemosExist(ids: readonly string[]): Promise<void> {
  const found = await db.memos.bulkGet([...ids])
  found.forEach((memo, i) => {
    if (!memo) throw new MemoNotFoundError(ids[i])
  })
}

function unique(ids: readonly string[]): string[] {
  return [...new Set(ids)]
}

/**
 * 具体化：元のメモから派生する問いを作る。text は1行に1つ（空の行は無視）。
 * 各行を「問い」のメモにし、元のメモ → 問い に「具体化」の線を張る。
 */
export async function concretize(parentId: string, text: string): Promise<Memo[]> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
  if (lines.length === 0) throw new EmptyMemoError()

  return db.transaction('rw', db.memos, db.links, async () => {
    await ensureMemosExist([parentId])
    const base = Date.now()
    // 1ミリ秒ずつずらして、一覧での順番を書いた順にそろえる
    const children = lines.map((line, i) => buildMemo(line, { kind: 'question', at: new Date(base + i) }))
    await db.memos.bulkAdd(children)
    await db.links.bulkAdd(children.map((child) => buildLink(parentId, child.id, 'concretize')))
    return children
  })
}

/**
 * 抽象化：2つ以上のメモに共通する上位の問いを作る。
 * 「上位の問い」のメモを作り、選んだメモそれぞれ → 上位の問い に「抽象化」の線を張る。
 */
export async function abstractify(memberIds: readonly string[], text: string): Promise<Memo> {
  const members = unique(memberIds)
  if (members.length < 2) throw new NotEnoughMemosError(2)
  const upper = buildMemo(text, { kind: 'abstract' })

  return db.transaction('rw', db.memos, db.links, async () => {
    await ensureMemosExist(members)
    await db.memos.add(upper)
    await db.links.bulkAdd(members.map((id) => buildLink(id, upper.id, 'abstract')))
    return upper
  })
}

export interface SeedInput {
  /** 作品案（必須）。メモの本文になる */
  idea: string
  problem: string
  tech: string
  firstStep: string
}

export const EMPTY_SEED: SeedInput = { idea: '', problem: '', tech: '', firstStep: '' }

function seedDetail(input: SeedInput): SeedDetail {
  return {
    problem: input.problem.trim(),
    tech: input.tech.trim(),
    firstStep: input.firstStep.trim(),
  }
}

/**
 * 構造化：選んだメモから「作品のタネ」を組み立てる。
 * 「作品のタネ」のメモを作り、もとのメモそれぞれ → 作品のタネ に「構造化」の線を張る。
 */
export async function createSeed(sourceIds: readonly string[], input: SeedInput): Promise<Memo> {
  const sources = unique(sourceIds)
  if (sources.length < 1) throw new NotEnoughMemosError(1)
  const seed = buildMemo(input.idea, { kind: 'seed', seed: seedDetail(input) })

  return db.transaction('rw', db.memos, db.links, async () => {
    await ensureMemosExist(sources)
    await db.memos.add(seed)
    await db.links.bulkAdd(sources.map((id) => buildLink(id, seed.id, 'structure')))
    return seed
  })
}

/** 作品のタネの4つの欄を書き換える */
export async function updateSeed(id: string, input: SeedInput): Promise<Memo> {
  const idea = input.idea.trim()
  if (idea === '') throw new EmptyMemoError()
  return db.transaction('rw', db.memos, async () => {
    const memo = await db.memos.get(id)
    if (!memo) throw new MemoNotFoundError(id)
    const updated: Memo = {
      ...memo,
      text: idea,
      seed: seedDetail(input),
      updatedAt: new Date().toISOString(),
    }
    await db.memos.put(updated)
    return updated
  })
}
