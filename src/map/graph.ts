// つながりマップ（docs/spec.md F8）の点と線。画面や Cytoscape には依存しない。

import type { Link, LinkType, Memo, MemoKind } from '../db/types'

export interface GraphNode {
  id: string
  label: string
  kind: MemoKind
}

export interface GraphEdge {
  id: string
  source: string
  target: string
  type: LinkType
  reason: string
}

export interface Graph {
  nodes: GraphNode[]
  edges: GraphEdge[]
  /** つながりがなくて表示していないメモの数 */
  hiddenCount: number
}

const LABEL_LENGTH = 12

/** 点に出す短いラベル（1行目の先頭だけ） */
export function nodeLabel(text: string, max = LABEL_LENGTH): string {
  const line = text.split('\n')[0].trim()
  const chars = Array.from(line)
  return chars.length > max ? chars.slice(0, max).join('') + '…' : line
}

/**
 * 全メモを点、採用済みの線を線にする。
 * includeIsolated が false なら、線が1本もないメモは出さない（数だけ数える）。
 */
export function buildGraph(
  memos: readonly Memo[],
  links: readonly Link[],
  { includeIsolated }: { includeIsolated: boolean },
): Graph {
  const ids = new Set(memos.map((m) => m.id))
  const edges: GraphEdge[] = links
    .filter((l) => l.status === 'accepted' && ids.has(l.fromId) && ids.has(l.toId))
    .map((l) => ({ id: l.id, source: l.fromId, target: l.toId, type: l.type, reason: l.reason }))

  const connected = new Set<string>()
  for (const e of edges) {
    connected.add(e.source)
    connected.add(e.target)
  }
  const shown = includeIsolated ? memos : memos.filter((m) => connected.has(m.id))
  return {
    nodes: shown.map((m) => ({ id: m.id, label: nodeLabel(m.text), kind: m.kind })),
    edges,
    hiddenCount: memos.length - shown.length,
  }
}
