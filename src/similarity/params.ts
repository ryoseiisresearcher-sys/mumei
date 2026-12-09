// 関連メモの候補の出し方を決める値（docs/spec.md §6-A）。
// 値を変えたら、試した結果を docs/devlog.md に残す。

/** 類似度がこれ以上のメモだけを候補にする（しきい値 θ） */
export const SIMILARITY_THRESHOLD = 0.1

/** 候補は多くてもこの件数まで（k） */
export const MAX_CANDIDATES = 5
