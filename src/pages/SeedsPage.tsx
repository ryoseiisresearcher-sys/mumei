import { SeedSummary } from '../components/SeedSummary'
import type { Memo } from '../db/types'
import { formatDateTime } from '../format'
import { useCorpus } from '../hooks/useCorpus'
import { hrefFor } from '../router'

/** 構造化でできた作品のタネの一覧 */
export function SeedsPage() {
  const corpus = useCorpus()
  if (!corpus) return <p className="muted">読み込み中…</p>

  const seeds = corpus.memos.filter((m) => m.kind === 'seed')

  function sourcesOf(seed: Memo): Memo[] {
    return corpus!.links
      .filter((l) => l.type === 'structure' && l.status === 'accepted' && l.toId === seed.id)
      .map((l) => corpus!.memosById.get(l.fromId))
      .filter((m): m is Memo => !!m)
  }

  return (
    <>
      <h1>作品のタネ（{seeds.length}件）</h1>
      {seeds.length === 0 ? (
        <div className="empty">
          <p>まだ作品のタネはありません。</p>
          <p>
            ホームで「選ぶ」からメモを選んで「作品のタネにする（構造化）」を押すか、メモの詳細から作ると、ここに並びます。
          </p>
          <a href={hrefFor({ name: 'home' })}>ホームへ</a>
        </div>
      ) : (
        <ul className="seed-list">
          {seeds.map((seed) => {
            const sources = sourcesOf(seed)
            return (
              <li key={seed.id} className="seed-card">
                <h2 className="seed-card-title">
                  <a href={hrefFor({ name: 'memo', id: seed.id })}>{seed.text}</a>
                </h2>
                <p className="seed-card-date muted">
                  <time dateTime={seed.createdAt}>{formatDateTime(seed.createdAt)}</time>
                </p>
                <SeedSummary memo={seed} />
                {sources.length > 0 && (
                  <div className="seed-sources">
                    <span className="link-role">もとのメモ</span>
                    <ul>
                      {sources.map((m) => (
                        <li key={m.id}>
                          <a href={hrefFor({ name: 'memo', id: m.id })}>{m.text}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
