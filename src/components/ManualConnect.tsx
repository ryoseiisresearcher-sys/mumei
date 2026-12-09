import { useState } from 'react'
import { acceptRelated } from '../db/links'
import type { Corpus } from '../hooks/useCorpus'
import { normalize } from '../similarity/tfidf'
import { KindLabel } from './KindLabel'

const MAX_RESULTS = 8

/** ほかのメモを検索して、手動で「関連」の線を張る（docs/spec.md F7） */
export function ManualConnect({ memoId, corpus }: { memoId: string; corpus: Corpus }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')

  // 自分自身と、すでに採用済みの線でつながっているメモは出さない
  const linked = new Set<string>()
  for (const l of corpus.links) {
    if (l.status !== 'accepted') continue
    if (l.fromId === memoId) linked.add(l.toId)
    if (l.toId === memoId) linked.add(l.fromId)
  }
  const q = normalize(query)
  const results = corpus.memos
    .filter((m) => m.id !== memoId && !linked.has(m.id))
    .filter((m) => q === '' || normalize(m.text).includes(q))
    .slice(0, MAX_RESULTS)

  async function connect(otherId: string) {
    try {
      await acceptRelated(memoId, otherId)
      setStatus('つなぎました')
      setQuery('')
      setOpen(false)
    } catch {
      setStatus('うまく保存できませんでした。もう一度試してください。')
    }
  }

  if (!open) {
    return (
      <div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setOpen(true)
            setStatus('')
          }}
        >
          手動でつなぐ
        </button>
        <p className="status" role="status">
          {status}
        </p>
      </div>
    )
  }

  return (
    <div className="manual-connect">
      <label htmlFor="connect-search">つなぐメモを探す</label>
      <input
        id="connect-search"
        type="search"
        value={query}
        autoFocus
        placeholder="言葉で絞りこむ"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      />
      {results.length === 0 ? (
        <p className="empty">つなげるメモが見つかりません。</p>
      ) : (
        <ul className="connect-results">
          {results.map((m) => (
            <li key={m.id}>
              <button type="button" className="connect-result" onClick={() => void connect(m.id)}>
                <KindLabel kind={m.kind} /> <span className="memo-card-text">{m.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="button-row">
        <button type="button" className="btn" onClick={() => setOpen(false)}>
          やめる
        </button>
      </div>
      <p className="status" role="status">
        {status}
      </p>
    </div>
  )
}
