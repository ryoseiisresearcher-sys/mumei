import { useState } from 'react'
import { SeedFields } from '../components/SeedFields'
import { SelectedMemos } from '../components/SelectedMemos'
import { createSeed, EMPTY_SEED, type SeedInput } from '../db/operations'
import type { Memo } from '../db/types'
import { useCorpus } from '../hooks/useCorpus'
import { hrefFor, navigate } from '../router'

/** 構造化：選んだメモを見ながら「作品のタネ」を組み立てる（docs/spec.md F6） */
export function StructurePage({ initialIds }: { initialIds: string[] }) {
  const corpus = useCorpus()
  const [ids, setIds] = useState(initialIds)
  const [seed, setSeed] = useState<SeedInput>(EMPTY_SEED)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!corpus) return <p className="muted">読み込み中…</p>

  const sources = ids.map((id) => corpus.memosById.get(id)).filter((m): m is Memo => !!m)
  const canSave = sources.length >= 1 && seed.idea.trim() !== '' && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      const created = await createSeed(
        sources.map((m) => m.id),
        seed,
      )
      navigate({ name: 'memo', id: created.id })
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
      <h1>作品のタネにする（構造化）</h1>
      <p className="page-intro">
        つながったメモを見ながら、つくりたいものを組み立てよう。最初の一歩は、明日できるくらい小さくてOK。
      </p>

      <div className="op-layout">
        <SelectedMemos
          selected={sources}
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
          <SeedFields value={seed} onChange={setSeed} idPrefix="seed" />
          {sources.length < 1 && <p className="hint">もとになるメモを1つ以上選ぶと保存できます。</p>}
          <div className="button-row">
            <button type="submit" className="btn btn-primary" disabled={!canSave}>
              作品のタネを保存する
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
