import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type KeyboardEvent } from 'react'
import { KindLabel } from '../components/KindLabel'
import { RelatedCandidates } from '../components/RelatedCandidates'
import { countAcceptedLinks, createMemo, getMemo, listMemos } from '../db/memos'
import { formatDateTime } from '../format'
import { useCorpus } from '../hooks/useCorpus'
import { hrefFor } from '../router'

function MemoComposer({ onSaved }: { onSaved: (memoId: string) => void }) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const canSave = text.trim() !== '' && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      const memo = await createMemo(text)
      setText('')
      setStatus('保存しました')
      onSaved(memo.id)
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

/** 保存した直後のメモに似ている過去メモ。見返さなくても、関係しそうな古いメモが戻ってくる */
function JustSavedCandidates({ memoId, onClose }: { memoId: string; onClose: () => void }) {
  const memo = useLiveQuery(() => getMemo(memoId), [memoId])
  const corpus = useCorpus()
  if (!memo || !corpus) return null
  return (
    <div className="just-saved">
      <RelatedCandidates
        memoId={memoId}
        corpus={corpus}
        headingId="just-saved-heading"
        heading={`「${memo.text.length > 20 ? memo.text.slice(0, 20) + '…' : memo.text}」に似ているメモ`}
        onClose={onClose}
      />
    </div>
  )
}

export function HomePage() {
  const [justSavedId, setJustSavedId] = useState<string | null>(null)
  return (
    <>
      <h1 className="visually-hidden">メモ一覧</h1>
      <MemoComposer onSaved={setJustSavedId} />
      {justSavedId && (
        <JustSavedCandidates
          key={justSavedId}
          memoId={justSavedId}
          onClose={() => setJustSavedId(null)}
        />
      )}
      <MemoList />
    </>
  )
}
