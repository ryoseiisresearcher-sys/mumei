import type { MemoKind } from './db/types'

export const KIND_LABELS: Record<MemoKind, string> = {
  memo: 'メモ',
  question: '問い',
  abstract: '上位の問い',
  seed: '作品のタネ',
}
