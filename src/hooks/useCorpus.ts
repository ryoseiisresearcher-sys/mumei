import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { listAllLinks } from '../db/links'
import { listMemos } from '../db/memos'
import type { Link, Memo } from '../db/types'
import { buildVectors, type SparseVector } from '../similarity/tfidf'

export interface Corpus {
  memos: Memo[]
  memosById: Map<string, Memo>
  links: Link[]
  vectors: Map<string, SparseVector>
}

/**
 * 全メモ・全線と、類似度計算用のベクトル。
 * ベクトルはメモが変わったときだけ計算し直す（線が変わっただけなら使い回す）。
 * 読み込み中は undefined。
 */
export function useCorpus(): Corpus | undefined {
  const memos = useLiveQuery(listMemos)
  const links = useLiveQuery(listAllLinks)
  const vectors = useMemo(() => (memos ? buildVectors(memos) : undefined), [memos])
  const memosById = useMemo(() => new Map((memos ?? []).map((m) => [m.id, m])), [memos])
  if (!memos || !links || !vectors) return undefined
  return { memos, memosById, links, vectors }
}
