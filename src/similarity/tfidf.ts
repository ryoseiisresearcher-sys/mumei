// 文字2-gram の TF-IDF ＋ コサイン類似度（docs/spec.md §6-A）
//
// 日本語は単語の区切りがないので、形態素解析の代わりに「2文字ずつ区切った断片（2-gram）」を
// 単語として扱う。例：「メモ帳」→「メモ」「モ帳」
//
// 各メモを「断片ごとの重み」を並べたベクトルにし、ベクトルどうしの向きの近さ（コサイン類似度）で
// 似ている度合いを 0〜1 で表す。

/** 断片 → 重み。ほとんどの断片は 0 なので、0 でないものだけを持つ（疎ベクトル） */
export type SparseVector = Map<string, number>

/**
 * 比べやすい形にそろえる。
 * NFKC で全角英数字を半角に・半角カナを全角にそろえ、英字を小文字にし、文字と数字以外（空白・記号）を除く
 */
export function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '')
}

/** 長さ2の部分文字列をすべて取り出す。1文字ならその1文字、空なら何もない */
export function grams(s: string): string[] {
  const chars = Array.from(s) // 絵文字や一部の漢字（サロゲートペア）を1文字として数えるため
  if (chars.length === 0) return []
  if (chars.length === 1) return [chars[0]]
  const result: string[] = []
  for (let i = 0; i < chars.length - 1; i++) {
    result.push(chars[i] + chars[i + 1])
  }
  return result
}

/**
 * すべてのメモのベクトルを作る。
 *
 *   tf(g, d) = d の中の g の数 / d の断片の総数        … そのメモの中でよく出る断片ほど大きい
 *   idf(g)   = ln((N + 1) / (df(g) + 1)) + 1          … 多くのメモに出る断片（「こと」など）ほど小さい
 *   重み     = tf × idf、最後にベクトルの長さを 1 にそろえる（L2 正規化）
 *
 * N は全メモ数、df(g) は g を含むメモの数。
 */
export function buildVectors(
  docs: readonly { id: string; text: string }[],
): Map<string, SparseVector> {
  const n = docs.length
  const countsByDoc = new Map<string, { counts: Map<string, number>; total: number }>()
  const df = new Map<string, number>()

  for (const doc of docs) {
    const gs = grams(normalize(doc.text))
    const counts = new Map<string, number>()
    for (const g of gs) counts.set(g, (counts.get(g) ?? 0) + 1)
    for (const g of counts.keys()) df.set(g, (df.get(g) ?? 0) + 1)
    countsByDoc.set(doc.id, { counts, total: gs.length })
  }

  const vectors = new Map<string, SparseVector>()
  for (const [id, { counts, total }] of countsByDoc) {
    const vec: SparseVector = new Map()
    let sumOfSquares = 0
    for (const [g, count] of counts) {
      const tf = count / total
      const idf = Math.log((n + 1) / ((df.get(g) ?? 0) + 1)) + 1
      const weight = tf * idf
      vec.set(g, weight)
      sumOfSquares += weight * weight
    }
    const length = Math.sqrt(sumOfSquares)
    if (length > 0) {
      for (const [g, weight] of vec) vec.set(g, weight / length)
    }
    vectors.set(id, vec)
  }
  return vectors
}

/**
 * コサイン類似度。どちらも長さ 1 にそろえてあるので、内積（同じ断片の重みの積の合計）がそのまま答えになる。
 * 共通の断片がなければ 0、まったく同じ比率なら 1。
 */
export function cosine(a: SparseVector, b: SparseVector): number {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  let dot = 0
  for (const [g, weight] of small) {
    const other = large.get(g)
    if (other !== undefined) dot += weight * other
  }
  return dot
}
