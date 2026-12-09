import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type KeyboardEvent } from 'react'
import { KindLabel } from '../components/KindLabel'
import { countAcceptedLinks, createMemo, listMemos } from '../db/memos'
import { formatDateTime } from '../format'
import { hrefFor } from '../router'

function MemoComposer() {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const canSave = text.trim() !== '' && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      await createMemo(text)
      setText('')
      setStatus('保存しました')
    } catch {
      setStatus('保存できませんでした。もう一度試してください。')
    } finally {
      setSaving(false)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // 日本語入力の変換中の Enter は無視する
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      void save()
    }
  }

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <label htmlFor="new-memo" className="composer-label">
        新しいメモ
      </label>
      <textarea
        id="new-memo"
        value={text}
        rows={3}
        placeholder="思いついたこと・気になる問いを書こう"
        onChange={(e) => {
          setText(e.target.value)
          setStatus('')
        }}
        onKeyDown={onKeyDown}
      />
      <div className="composer-row">
        <span className="hint">Ctrl + Enter（Mac は ⌘ + Enter）でも保存</span>
        <button type="submit" className="btn btn-primary" disabled={!canSave}>
          保存する
        </button>
      </div>
      <p className="status" role="status">
        {status}
      </p>
    </form>
  )
}

function MemoList() {
  const memos = useLiveQuery(listMemos)
  const counts = useLiveQuery(countAcceptedLinks)

  if (memos === undefined) return <p className="muted">読み込み中…</p>

  return (
    <section aria-labelledby="memo-list-heading">
      <h2 id="memo-list-heading" className="section-heading">
        メモ（{memos.length}件）
      </h2>
      {memos.length === 0 ? (
        <p className="empty">まだメモがありません。思いついたことを、まずは1つ書いてみよう。</p>
      ) : (
        <ul className="memo-list">
          {memos.map((memo) => (
            <li key={memo.id}>
              <a className="memo-card" href={hrefFor({ name: 'memo', id: memo.id })}>
                <span className="memo-card-meta">
                  <KindLabel kind={memo.kind} />
                  <time dateTime={memo.createdAt}>{formatDateTime(memo.createdAt)}</time>
                </span>
                <span className="memo-card-text">{memo.text}</span>
                <span className="memo-card-foot">つながり {counts?.get(memo.id) ?? 0}件</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function HomePage() {
  return (
    <>
      <h1 className="visually-hidden">メモ一覧</h1>
      <MemoComposer />
      <MemoList />
    </>
  )
}
