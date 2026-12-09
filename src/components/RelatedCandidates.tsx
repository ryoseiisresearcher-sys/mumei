import { useState } from 'react'
import { acceptRelated, rejectRelated } from '../db/links'
import type { Corpus } from '../hooks/useCorpus'
import { hrefFor } from '../router'
import { findCandidates } from '../similarity/candidates'
import { KindLabel } from './KindLabel'

interface Props {
  memoId: string
  corpus: Corpus
  /** 見出しの id（aria-labelledby 用に、画面内で重ならないようにする） */
  headingId: string
  heading: string
  /** 候補が0件のときに出す文。省略すると何も出さない */
  emptyText?: string
  /** 渡すと、候補が出ているときに「候補を閉じる」ボタンを出す */
  onClose?: () => void
}

/**
 * 似ている過去メモの候補（docs/spec.md F3）。端末内の類似度計算だけで出し、外部には何も送らない。
 * 「つなぐ」で関連の線ができ、「関係ない」で却下する（却下した組み合わせは二度と出ない）。
 */
export function RelatedCandidates({ memoId, corpus, headingId, heading, emptyText, onClose }: Props) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const candidates = findCandidates(memoId, corpus.memos, corpus.vectors, corpus.links)
  if (candidates.length === 0 && !emptyText && !status) return null

  async function decide(otherId: string, accept: boolean) {
    setBusy(true)
    try {
      if (accept) {
        await acceptRelated(memoId, otherId)
        setStatus('つなぎました')
      } else {
        await rejectRelated(memoId, otherId)
        setStatus('候補から外しました')
      }
    } catch {
      setStatus('うまく保存できませんでした。もう一度試してください。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="candidates" aria-labelledby={headingId}>
      <h2 id={headingId} className="section-heading">
        {heading}
      </h2>
      {candidates.length === 0 ? (
        emptyText && <p className="empty">{emptyText}</p>
      ) : (
        <ul className="candidate-list">
          {candidates.map(({ memo, score }) => (
            <li key={memo.id} className="candidate">
              <a className="candidate-body" href={hrefFor({ name: 'memo', id: memo.id })}>
                <span className="memo-card-meta">
                  <KindLabel kind={memo.kind} />
                  <span>一致度 {Math.round(score * 100)}%</span>
                </span>
                <span className="memo-card-text">{memo.text}</span>
              </a>
              <div className="candidate-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  aria-label={`「${memo.text.slice(0, 30)}」とつなぐ`}
                  onClick={() => void decide(memo.id, true)}
                >
                  つなぐ
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  aria-label={`「${memo.text.slice(0, 30)}」は関係ない`}
                  onClick={() => void decide(memo.id, false)}
                >
                  関係ない
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {onClose && candidates.length > 0 && (
        <button type="button" className="btn btn-small" onClick={onClose}>
          候補を閉じる
        </button>
      )}
      <p className="status" role="status">
        {status}
      </p>
    </section>
  )
}
