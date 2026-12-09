import type { MemoKind } from '../db/types'
import { KIND_LABELS } from '../labels'

/** メモの種類のラベル。色だけでなく文字でも種類がわかるようにする */
export function KindLabel({ kind }: { kind: MemoKind }) {
  return <span className={`kind kind-${kind}`}>{KIND_LABELS[kind]}</span>
}
