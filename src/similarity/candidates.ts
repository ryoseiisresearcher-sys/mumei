import type { Link, Memo } from '../db/types'
import { MAX_CANDIDATES, SIMILARITY_THRESHOLD } from './params'
import { cosine, type SparseVector } from './tfidf'

export interface Candidate {
  memo: Memo
  /** コサイン類似度（0〜1） */
  score: number
}

export interface CandidateOptions {
  threshold?: number
  limit?: number
}

/**
 * 候補に出さない相手のメモ。
 * - すでに採用済みの線（種類も向きも問わない）でつながっている
 * - 「関連」の候補として却下済み
 */
export function excludedPartners(targetId: string, links: readonly Link[]): Set<string> {
  const excluded = new Set<string>()
  for (const link of links) {
    if (link.fromId !== targetId && link.toId !== targetId) continue
    const other = link.fromId === targetId ? link.toId : link.fromId
    if (link.status === 'accepted' || (link.type === 'related' && link.status === 'rejected')) {
      excluded.add(other)
    }
  }
  return excluded
}

/**
 * targetId のメモに似ている過去メモを、類似度の高い順に返す。
 * 1. ほかの全メモとの類似度を計算する
 * 2. つながっている・却下済みの相手を除く
 * 3. しきい値以上のものを高い順に並べ、上位 limit 件にする
 */
export function findCandidates(
  targetId: string,
  memos: readonly Memo[],
  vectors: ReadonlyMap<string, SparseVector>,
  links: readonly Link[],
  { threshold = SIMILARITY_THRESHOLD, limit = MAX_CANDIDATES }: CandidateOptions = {},
): Candidate[] {
  const target = vectors.get(targetId)
  if (!target || target.size === 0) return []
  const excluded = excludedPartners(targetId, links)

  const candidates: Candidate[] = []
  for (const memo of memos) {
    if (memo.id === targetId || excluded.has(memo.id)) continue
    const vec = vectors.get(memo.id)
    if (!vec || vec.size === 0) continue
    const score = cosine(target, vec)
    if (score >= threshold) candidates.push({ memo, score })
  }
  candidates.sort((a, b) => b.score - a.score)
  return candidates.slice(0, limit)
}
