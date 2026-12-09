import { useState } from 'react'
import type { Memo } from '../db/types'
import { normalize } from '../similarity/tfidf'
import { KindLabel } from './KindLabel'

interface Props {
  /** 選べるメモ（すでに選んだものなどは、呼ぶ側で除いておく） */
  memos: readonly Memo[]
  onPick: (memoId: string) => void
  inputId: string
  label: string
  emptyText: string
  maxResults?: number
  onEscape?: () => void
}

/** 言葉で絞りこんで、メモを1つ選ぶ */
export function MemoPicker({
  memos,
  onPick,
  inputId,
  label,
  emptyText,
  maxResults = 8,
  onEscape,
}: Props) {
  const [query, setQuery] = useState('')
  const q = normalize(query)
  const results = memos.filter((m) => q === '' || normalize(m.text).includes(q)).slice(0, maxResults)

  return (
    <div className="memo-picker">
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        type="search"
        value={query}
        autoFocus
        placeholder="言葉で絞りこむ"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onEscape?.()
        }}
      />
      {results.length === 0 ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <ul className="connect-results">
          {results.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className="connect-result"
                onClick={() => {
                  onPick(m.id)
                  setQuery('')
                }}
              >
                <KindLabel kind={m.kind} /> <span className="memo-card-text">{m.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
