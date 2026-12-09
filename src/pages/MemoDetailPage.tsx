import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type KeyboardEvent } from 'react'
import { KindLabel } from '../components/KindLabel'
import { deleteMemo, getMemo, updateMemoText } from '../db/memos'
import type { Memo } from '../db/types'
import { formatDateTime } from '../format'
import { hrefFor, navigate } from '../router'

function BackLink() {
  return (
    <a className="back-link" href={hrefFor({ name: 'home' })}>
      ← 一覧にもどる
    </a>
  )
}

function MemoEditor({ memo, onDone }: { memo: Memo; onDone: () => void }) {
  const [draft, setDraft] = useState(memo.text)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const canSave = draft.trim() !== '' && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      await updateMemoText(memo.id, draft)
      onDone()
    } catch {
      setError('保存できませんでした。もう一度試してください。')
      setSaving(false)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      void save()
    }
    if (e.key === 'Escape') onDone()
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <label htmlFor="edit-memo" className="visually-hidden">
        メモの本文
      </label>
      <textarea
        id="edit-memo"
        value={draft}
        rows={6}
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={!canSave}>
          保存する
        </button>
        <button type="button" className="btn" onClick={onDone}>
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

export function MemoDetailPage({ id }: { id: string }) {
  const memo = useLiveQuery(() => getMemo(id), [id])
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (memo === undefined || deleting) return <p className="muted">読み込み中…</p>

  if (memo === null) {
    return (
      <>
        <BackLink />
        <h1>メモが見つかりません</h1>
        <p>削除されたか、別の端末で書いたメモかもしれません。</p>
      </>
    )
  }

  async function remove() {
    if (!window.confirm('このメモを削除しますか？\nつながりの線も一緒に消えます。')) return
    setDeleting(true)
    try {
      await deleteMemo(id)
      navigate({ name: 'home' })
    } catch {
      setDeleting(false)
      window.alert('削除できませんでした。もう一度試してください。')
    }
  }

  return (
    <>
      <BackLink />
      <article className="memo-detail">
        <header className="memo-detail-meta">
          <KindLabel kind={memo.kind} />
          <span className="muted">
            作成 <time dateTime={memo.createdAt}>{formatDateTime(memo.createdAt)}</time>
            {memo.updatedAt !== memo.createdAt && (
              <>
                {' '}
                ／ 更新 <time dateTime={memo.updatedAt}>{formatDateTime(memo.updatedAt)}</time>
              </>
            )}
          </span>
        </header>
        <h1 className="visually-hidden">メモの詳細</h1>
        {editing ? (
          <MemoEditor memo={memo} onDone={() => setEditing(false)} />
        ) : (
          <>
            <p className="memo-detail-text">{memo.text}</p>
            <div className="button-row">
              <button type="button" className="btn" onClick={() => setEditing(true)}>
                編集する
              </button>
              <button type="button" className="btn btn-danger" onClick={() => void remove()}>
                削除する
              </button>
            </div>
          </>
        )}
      </article>

      <section aria-labelledby="links-heading">
        <h2 id="links-heading" className="section-heading">
          つながり
        </h2>
        <p className="empty">まだつながりはありません。</p>
      </section>
    </>
  )
}
