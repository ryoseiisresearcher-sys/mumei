import { useRef, useState, type KeyboardEvent } from 'react'
import { concretize } from '../db/operations'
import type { Memo } from '../db/types'
import { hrefFor } from '../router'
import type { Hint } from '../hints'
import { HintButtons } from './HintButtons'

const HINTS: Hint[] = [
  { label: 'なぜ〜？', insert: 'なぜ？', caret: 2 },
  { label: 'どうすれば〜？', insert: 'どうすれば？', caret: 5 },
  { label: '〜とは？', insert: 'とは？', caret: 0 },
]

function countLines(text: string): number {
  return text.split(/\r?\n/).filter((line) => line.trim() !== '').length
}

/** 具体化：元のメモから派生する問いを書く（docs/spec.md F4） */
export function ConcretizePanel({ parent }: { parent: Memo }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState<Memo[]>([])
  const [error, setError] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const count = countLines(text)

  async function save() {
    if (count === 0 || saving) return
    setSaving(true)
    setError('')
    try {
      setCreated(await concretize(parent.id, text))
      setText('')
      setOpen(false)
    } catch {
      setError('保存できませんでした。もう一度試してください。')
    } finally {
      setSaving(false)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      void save()
    }
    if (e.key === 'Escape') setOpen(false)
  }

  if (!open) {
    return (
      <div>
        <button
          type="button"
          className="btn btn-op btn-concretize"
          onClick={() => {
            setOpen(true)
            setCreated([])
          }}
        >
          問いを広げる（具体化）
        </button>
        {created.length > 0 && (
          <div className="status" role="status">
            <p>問いを{created.length}つ追加しました。開くと、似ているメモの候補も見られます。</p>
            <ul className="created-list">
              {created.map((m) => (
                <li key={m.id}>
                  <a href={hrefFor({ name: 'memo', id: m.id })}>{m.text}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )
  }

  return (
    <form
      className="op-panel"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <label htmlFor="concretize-input" className="op-panel-label">
        このメモから派生する問い（1行に1つ）
      </label>
      <p className="hint">より細かく、具体的な問いにしてみよう。</p>
      <textarea
        id="concretize-input"
        ref={textareaRef}
        value={text}
        rows={4}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <HintButtons hints={HINTS} text={text} setText={setText} textareaRef={textareaRef} />
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={count === 0 || saving}>
          {count > 0 ? `${count}つの問いを保存する` : '問いを保存する'}
        </button>
        <button type="button" className="btn" onClick={() => setOpen(false)}>
          やめる
        </button>
      </div>
      {error && (
        <p className="status error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
