import { useState } from 'react'
import type { Memo } from '../db/types'
import { KindLabel } from './KindLabel'
import { MemoPicker } from './MemoPicker'

/** 抽象化・構造化の画面で、選んだメモを見ながら外したり足したりする */
export function SelectedMemos({
  selected,
  allMemos,
  onRemove,
  onAdd,
}: {
  selected: readonly Memo[]
  allMemos: readonly Memo[]
  onRemove: (memoId: string) => void
  onAdd: (memoId: string) => void
}) {
  const [adding, setAdding] = useState(false)
  const selectedIds = new Set(selected.map((m) => m.id))

  return (
    <section className="selected-memos" aria-labelledby="selected-heading">
      <h2 id="selected-heading" className="section-heading">
        選んだメモ（{selected.length}件）
      </h2>
      {selected.length === 0 ? (
        <p className="empty">まだメモを選んでいません。「メモを足す」から選ぼう。</p>
      ) : (
        <ul className="selected-list">
          {selected.map((m) => (
            <li key={m.id} className="selected-item">
              <span>
                <KindLabel kind={m.kind} /> <span className="selected-text">{m.text}</span>
              </span>
              <button
                type="button"
                className="btn btn-small"
                aria-label={`「${m.text.slice(0, 30)}」を外す`}
                onClick={() => onRemove(m.id)}
              >
                外す
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <div className="manual-connect">
          <MemoPicker
            memos={allMemos.filter((m) => !selectedIds.has(m.id))}
            onPick={(id) => {
              onAdd(id)
              setAdding(false)
            }}
            inputId="add-memo-search"
            label="足すメモを探す"
            emptyText="足せるメモが見つかりません。"
            onEscape={() => setAdding(false)}
          />
          <div className="button-row">
            <button type="button" className="btn" onClick={() => setAdding(false)}>
              やめる
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-small" onClick={() => setAdding(true)}>
          メモを足す
        </button>
      )}
    </section>
  )
}
