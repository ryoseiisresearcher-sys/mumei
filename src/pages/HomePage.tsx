import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type KeyboardEvent } from 'react'
import { KindLabel } from '../components/KindLabel'
import { RelatedCandidates } from '../components/RelatedCandidates'
import { insertSample } from '../db/dataOps'
import { countAcceptedLinks, createMemo, getMemo, listMemos } from '../db/memos'
import type { Memo } from '../db/types'
import { formatDateTime } from '../format'
import { useCorpus } from '../hooks/useCorpus'
import { hrefFor, navigate } from '../router'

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

function MemoCardContent({ memo, linkCount }: { memo: Memo; linkCount: number }) {
  return (
    <>
      <span className="memo-card-meta">
        <KindLabel kind={memo.kind} />
        <time dateTime={memo.createdAt}>{formatDateTime(memo.createdAt)}</time>
      </span>
      <span className="memo-card-text">{memo.text}</span>
      <span className="memo-card-foot">つながり {linkCount}件</span>
    </>
  )
}

/** 選択モードのときに下に出る操作のバー（抽象化は2つ以上、構造化は1つ以上） */
function SelectionBar({ selected, onCancel }: { selected: string[]; onCancel: () => void }) {
  return (
    <div className="selection-bar" role="region" aria-label="選んだメモの操作">
      <span className="selection-count" aria-live="polite">
        {selected.length}件選択中
      </span>
      <div className="selection-actions">
        <button
          type="button"
          className="btn btn-op btn-abstract"
          disabled={selected.length < 2}
          onClick={() => navigate({ name: 'abstract', ids: selected })}
        >
          まとめる（抽象化）
        </button>
        <button
          type="button"
          className="btn btn-op btn-structure"
          disabled={selected.length < 1}
          onClick={() => navigate({ name: 'structure', ids: selected })}
        >
          作品のタネにする（構造化）
        </button>
        <button type="button" className="btn btn-small" onClick={onCancel}>
          やめる
        </button>
      </div>
      {selected.length < 2 && <p className="hint">まとめる（抽象化）は2つ以上選ぶと押せます。</p>}
    </div>
  )
}

/** メモが0件のとき。使い始めでも価値が伝わるよう、サンプルと取り込みへの入口を出す */
function EmptyState() {
  const [error, setError] = useState('')
  return (
    <div className="empty">
      <p>まだメモがありません。思いついたことを、まずは1つ書いてみよう。</p>
      <p>どんなアプリか先に試したいときは、サンプルを入れてみてください。</p>
      <div className="button-row">
        <button
          type="button"
          className="btn"
          onClick={() => {
            insertSample().catch(() => setError('サンプルを入れられませんでした。'))
          }}
        >
          サンプルを入れてみる
        </button>
        <a className="btn btn-link" href={hrefFor({ name: 'settings' })}>
          ほかのメモアプリから取り込む
        </a>
      </div>
      {error && (
        <p className="status error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function MemoList() {
  const memos = useLiveQuery(listMemos)
  const counts = useLiveQuery(countAcceptedLinks)
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<string[]>([])

  if (memos === undefined) return <p className="muted">読み込み中…</p>

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function stopSelecting() {
    setSelecting(false)
    setSelected([])
  }

  return (
    <section aria-labelledby="memo-list-heading">
      <div className="list-header">
        <h2 id="memo-list-heading" className="section-heading">
          メモ（{memos.length}件）
        </h2>
        {memos.length > 0 && !selecting && (
          <button type="button" className="btn btn-small" onClick={() => setSelecting(true)}>
            選ぶ
          </button>
        )}
      </div>
      {selecting && (
        <p className="hint">まとめたいメモ・作品のタネにしたいメモを選んでください。</p>
      )}
      {memos.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="memo-list">
          {memos.map((memo) => (
            <li key={memo.id}>
              {selecting ? (
                <label
                  className={`memo-card selectable${selected.includes(memo.id) ? ' is-selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    className="select-check"
                    checked={selected.includes(memo.id)}
                    onChange={() => toggle(memo.id)}
                  />
                  <MemoCardContent memo={memo} linkCount={counts?.get(memo.id) ?? 0} />
                </label>
              ) : (
                <a className="memo-card" href={hrefFor({ name: 'memo', id: memo.id })}>
                  <MemoCardContent memo={memo} linkCount={counts?.get(memo.id) ?? 0} />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {selecting && <SelectionBar selected={selected} onCancel={stopSelecting} />}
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
