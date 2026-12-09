import { useRef, useState } from 'react'
import { HintButtons } from '../components/HintButtons'
import type { Hint } from '../hints'
import { SelectedMemos } from '../components/SelectedMemos'
import { abstractify } from '../db/operations'
import type { Memo } from '../db/types'
import { useCorpus } from '../hooks/useCorpus'
import { hrefFor, navigate } from '../router'

const HINTS: Hint[] = [
  { label: 'そもそも〜とは？', insert: 'そもそもとは？', caret: 4 },
  { label: '人はなぜ〜のか？', insert: '人はなぜのか？', caret: 4 },
  { label: '〜に共通するのは？', insert: 'に共通するのは？', caret: 0 },
]

/** 抽象化：2つ以上のメモに共通する上位の問いを書く（docs/spec.md F5） */
export function AbstractPage({ initialIds }: { initialIds: string[] }) {
  const corpus = useCorpus()
  const [ids, setIds] = useState(initialIds)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  if (!corpus) return <p className="muted">読み込み中…</p>

  // 消されたメモは除く
  const members = ids.map((id) => corpus.memosById.get(id)).filter((m): m is Memo => !!m)
  const canSave = members.length >= 2 && text.trim() !== '' && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      const upper = await abstractify(
        members.map((m) => m.id),
        text,
      )
      navigate({ name: 'memo', id: upper.id })
    } catch {
      setError('保存できませんでした。もう一度試してください。')
      setSaving(false)
    }
  }

  return (
    <>
      <a className="back-link" href={hrefFor({ name: 'home' })}>
        ← 一覧にもどる
      </a>
      <h1>まとめる（抽象化）</h1>
      <p className="page-intro">選んだメモに共通する、より大きな問いを書こう。</p>

      <div className="op-layout">
        <SelectedMemos
          selected={members}
          allMemos={corpus.memos}
          onRemove={(id) => setIds((prev) => prev.filter((x) => x !== id))}
          onAdd={(id) => setIds((prev) => [...prev, id])}
        />

        <form
          className="op-panel"
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <label htmlFor="abstract-input" className="op-panel-label">
            上位の問い
          </label>
          <textarea
            id="abstract-input"
            ref={textareaRef}
            value={text}
            rows={3}
            onChange={(e) => setText(e.target.value)}
          />
          <HintButtons hints={HINTS} text={text} setText={setText} textareaRef={textareaRef} />
          {members.length < 2 && <p className="hint">メモを2つ以上選ぶと保存できます。</p>}
          <div className="button-row">
            <button type="submit" className="btn btn-primary" disabled={!canSave}>
              上位の問いを保存する
            </button>
          </div>
          {error && (
            <p className="status error" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </>
  )
}
