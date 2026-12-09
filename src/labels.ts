import type { Link, LinkType, MemoKind } from './db/types'

export const KIND_LABELS: Record<MemoKind, string> = {
  memo: 'メモ',
  question: '問い',
  abstract: '上位の問い',
  seed: '作品のタネ',
}

export const LINK_TYPE_LABELS: Record<LinkType, string> = {
  concretize: '具体化',
  abstract: '抽象化',
  related: '関連',
  structure: '構造化',
}

/** memoId のメモから見た、線の相手の役割（例：具体化の線の先は「派生した問い」） */
export function linkRoleLabel(link: Link, memoId: string): string {
  const outgoing = link.fromId === memoId
  switch (link.type) {
    case 'related':
      return '関連するメモ'
    case 'concretize':
      return outgoing ? '派生した問い（具体化）' : '元のメモ（具体化）'
    case 'abstract':
      return outgoing ? '上位の問い（抽象化）' : 'まとめたメモ（抽象化）'
    case 'structure':
      return outgoing ? '作品のタネ（構造化）' : 'もとのメモ（構造化）'
  }
}
