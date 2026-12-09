import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type KeyboardEvent } from 'react'
import { ConcretizePanel } from '../components/ConcretizePanel'
import { KindLabel } from '../components/KindLabel'
import { LinkList } from '../components/LinkList'
import { ManualConnect } from '../components/ManualConnect'
import { RelatedCandidates } from '../components/RelatedCandidates'
import { SeedFields } from '../components/SeedFields'
import { SeedSummary } from '../components/SeedSummary'
import { deleteMemo, getMemo, updateMemoText } from '../db/memos'
import { updateSeed, type SeedInput } from '../db/operations'
import type { Memo } from '../db/types'
import { formatDateTime } from '../format'
import { useCorpus, type Corpus } from '../hooks/useCorpus'
import { hrefFor, navigate } from '../router'

function BackLink() {
  return (
    <a className="back-link" href={hrefFor({ name: 'home' })}>
      ← 一覧にもどる
    </a>
  )
}

function MemoEditor({
  memo,
  onDone,
}: {
  memo: Memo
  /** 保存したときは保存後のメモ、やめたときは null */
  onDone: (saved: Memo | null) => void
}) {
  const [draft, setDraft] = useState(memo.text)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const canSave = draft.trim() !== '' && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      onDone(await updateMemoText(memo.id, draft))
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
    if (e.key === 'Escape') onDone(null)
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
        <button type="button" className="btn" onClick={() => onDone(null)}>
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

function SeedEditor({ memo, onDone }: { memo: Memo; onDone: (saved: Memo | null) => void }) {
  const [value, setValue] = useState<SeedInput>({
    idea: memo.text,
    problem: memo.seed?.problem ?? '',
    tech: memo.seed?.tech ?? '',
    firstStep: memo.seed?.firstStep ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const canSave = value.idea.trim() !== '' && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      onDone(await updateSeed(memo.id, value))
    } catch {
      setError('保存できませんでした。もう一度試してください。')
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <SeedFields value={value} onChange={setValue} idPrefix="edit-seed" />
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={!canSave}>
          保存する
        </button>
        <button type="button" className="btn" onClick={() => onDone(null)}>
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

/** 採用済みの線でつながっているメモの id */
function linkedIds(memoId: string, corpus: Corpus | undefined): string[] {
  if (!corpus) return []
  const ids = new Set<string>()
  for (const l of corpus.links) {
    if (l.status !== 'accepted') continue
    if (l.fromId === memoId) ids.add(l.toId)
    if (l.toId === memoId) ids.add(l.fromId)
  }
  return [...ids]
}

export function MemoDetailPage({ id }: { id: string }) {
  const liveMemo = useLiveQuery(() => getMemo(id), [id])
  const corpus = useCorpus()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  // 保存直後は読み直しが一瞬遅れて古い本文が見えるため、保存した内容を先に表示する
  const [justSaved, setJustSaved] = useState<Memo | null>(null)
  const memo =
    liveMemo && justSaved && justSaved.updatedAt > liveMemo.updatedAt ? justSaved : liveMemo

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
          memo.kind === 'seed' ? (
            <SeedEditor
              memo={memo}
              onDone={(saved) => {
                if (saved) setJustSaved(saved)
                setEditing(false)
              }}
            />
          ) : (
            <MemoEditor
              memo={memo}
              onDone={(saved) => {
                if (saved) setJustSaved(saved)
                setEditing(false)
              }}
            />
          )
        ) : (
          <>
            {memo.kind === 'seed' && <p className="link-role seed-idea-label">作品案</p>}
            <p className="memo-detail-text">{memo.text}</p>
            {memo.kind === 'seed' && <SeedSummary memo={memo} />}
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

      <section aria-labelledby="ops-heading">
        <h2 id="ops-heading" className="section-heading">
          広げる・組み立てる
        </h2>
        <div className="ops">
          <ConcretizePanel key={memo.id} parent={memo} />
          <button
            type="button"
            className="btn btn-op btn-structure"
            onClick={() => navigate({ name: 'structure', ids: [id, ...linkedIds(id, corpus)] })}
          >
            作品のタネにする（構造化）
          </button>
        </div>
        <p className="hint">複数のメモをまとめる（抽象化）は、ホームの「選ぶ」からできます。</p>
      </section>

      <section aria-labelledby="links-heading">
        <h2 id="links-heading" className="section-heading">
          つながり
        </h2>
        {corpus ? (
          <>
            <LinkList memoId={id} links={corpus.links} memosById={corpus.memosById} />
            <div className="manual-connect-wrap">
              <ManualConnect memoId={id} corpus={corpus} />
            </div>
          </>
        ) : (
          <p className="muted">読み込み中…</p>
        )}
      </section>

      {corpus && (
        <RelatedCandidates
          memoId={id}
          corpus={corpus}
          headingId="candidates-heading"
          heading="似ているメモ（候補）"
          emptyText="今のところ、似ているメモは見つかっていません。"
        />
      )}
    </>
  )
}
