import type { Memo } from '../db/types'

/** 作品のタネの「課題／技術／最初の一歩」 */
export function SeedSummary({ memo }: { memo: Memo }) {
  const rows: [string, string][] = [
    ['解決したい課題', memo.seed?.problem ?? ''],
    ['使えそうな技術', memo.seed?.tech ?? ''],
    ['最初の一歩', memo.seed?.firstStep ?? ''],
  ]
  return (
    <dl className="seed-summary">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={value ? undefined : 'muted'}>{value || '（未記入）'}</dd>
        </div>
      ))}
    </dl>
  )
}
