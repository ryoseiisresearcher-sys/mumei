import { useState } from 'react'
import { removeLink, updateLinkReason } from '../db/links'
import type { Link, Memo } from '../db/types'
import { linkRoleLabel } from '../labels'
import { hrefFor } from '../router'
import { KindLabel } from './KindLabel'

function ReasonEditor({ link, onDone }: { link: Link; onDone: () => void }) {
  const [draft, setDraft] = useState(link.reason)
  const inputId = `reason-${link.id}`
  return (
    <form
      className="reason-editor"
      onSubmit={async (e) => {
        e.preventDefault()
        await updateLinkReason(link.id, draft)
        onDone()
      }}
    >
      <label htmlFor={inputId}>つながりの理由</label>
      <input
        id={inputId}
        type="text"
        value={draft}
        autoFocus
        placeholder="例：どちらも朝の過ごし方の話"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onDone()
        }}
      />
      <div className="button-row">
        <button type="submit" className="btn btn-primary">
          保存する
        </button>
        <button type="button" className="btn" onClick={onDone}>
          やめる
        </button>
      </div>
    </form>
  )
}

function LinkItem({ link, memoId, other }: { link: Link; memoId: string; other: Memo }) {
  const [editing, setEditing] = useState(false)

  async function remove() {
    if (!window.confirm('この線を外しますか？')) return
    await removeLink(link.id)
  }

  return (
    <li className={`link-item link-${link.type}`}>
      <span className="link-role">{linkRoleLabel(link, memoId)}</span>
      <a className="link-other" href={hrefFor({ name: 'memo', id: other.id })}>
        <KindLabel kind={other.kind} /> <span className="memo-card-text">{other.text}</span>
      </a>
      {editing ? (
        <ReasonEditor link={link} onDone={() => setEditing(false)} />
      ) : (
        <>
          {link.reason && <p className="link-reason">理由：{link.reason}</p>}
          <div className="button-row">
            <button type="button" className="btn btn-small" onClick={() => setEditing(true)}>
              {link.reason ? '理由を直す' : '理由を書く'}
            </button>
            <button type="button" className="btn btn-small" onClick={() => void remove()}>
              線を外す
            </button>
          </div>
        </>
      )}
    </li>
  )
}

/** memoId のメモにつながっている線（採用済みのみ） */
export function LinkList({
  memoId,
  links,
  memosById,
}: {
  memoId: string
  links: readonly Link[]
  memosById: ReadonlyMap<string, Memo>
}) {
  const mine = links
    .filter((l) => l.status === 'accepted' && (l.fromId === memoId || l.toId === memoId))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  if (mine.length === 0) return <p className="empty">まだつながりはありません。</p>

  return (
    <ul className="link-list">
      {mine.map((link) => {
        const other = memosById.get(link.fromId === memoId ? link.toId : link.fromId)
        if (!other) return null
        return <LinkItem key={link.id} link={link} memoId={memoId} other={other} />
      })}
    </ul>
  )
}
