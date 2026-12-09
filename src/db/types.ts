// データモデル（docs/spec.md §5）

/** 普通のメモ／派生した問い（具体化）／上位の問い（抽象化）／作品のタネ（構造化） */
export type MemoKind = 'memo' | 'question' | 'abstract' | 'seed'

/** 手で書いた／取り込んだ／サンプル */
export type MemoSource = 'typed' | 'imported' | 'sample'

/** 作品のタネだけが持つ欄。作品案は Memo.text に入れる */
export interface SeedDetail {
  problem: string
  tech: string
  firstStep: string
}

export interface Memo {
  id: string
  text: string
  kind: MemoKind
  seed?: SeedDetail
  source: MemoSource
  createdAt: string
  updatedAt: string
}

export type LinkType = 'concretize' | 'abstract' | 'related' | 'structure'

export type LinkStatus = 'accepted' | 'rejected'

export interface Link {
  id: string
  fromId: string
  toId: string
  type: LinkType
  reason: string
  status: LinkStatus
  createdAt: string
}
