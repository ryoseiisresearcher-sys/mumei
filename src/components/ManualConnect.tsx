import { useState } from 'react'
import { acceptRelated } from '../db/links'
import type { Corpus } from '../hooks/useCorpus'
import { MemoPicker } from './MemoPicker'

/** ほかのメモを検索して、手動で「関連」の線を張る（docs/spec.md F7） */
export function ManualConnect({ memoId, corpus }: { memoId: string; corpus: Corpus }) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('')

  async function connect(otherId: string) {
    try {
      await acceptRelated(memoId, otherId)
      setStatus('つなぎました')
      setOpen(false)
    } catch {
      setStatus('うまく保存できませんでした。もう一度試してください。')
    }
  }

  if (!open) {
    return (
      <div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setOpen(true)
            setStatus('')
          }}
        >
          手動でつなぐ
        </button>
        <p className="status" role="status">
          {status}
        </p>
      </div>
    )
  }

  // 自分自身と、すでに採用済みの線でつながっているメモは出さない
  const linked = new Set<string>([memoId])
  for (const l of corpus.links) {
    if (l.status !== 'accepted') continue
    if (l.fromId === memoId) linked.add(l.toId)
    if (l.toId === memoId) linked.add(l.fromId)
  }

  return (
    <div className="manual-connect">
      <MemoPicker
        memos={corpus.memos.filter((m) => !linked.has(m.id))}
        onPick={(id) => void connect(id)}
        inputId="connect-search"
        label="つなぐメモを探す"
        emptyText="つなげるメモが見つかりません。"
        onEscape={() => setOpen(false)}
      />
      <div className="button-row">
        <button type="button" className="btn" onClick={() => setOpen(false)}>
          やめる
        </button>
      </div>
      <p className="status" role="status">
        {status}
      </p>
    </div>
  )
}
