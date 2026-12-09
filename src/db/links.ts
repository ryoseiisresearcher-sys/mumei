import { db } from './db'
import { MemoNotFoundError } from './memos'
import type { Link, LinkStatus, LinkType } from './types'

export class SelfLinkError extends Error {
  constructor() {
    super('同じメモどうしはつなげません')
    this.name = 'SelfLinkError'
  }
}

export interface LinkInput {
  fromId: string
  toId: string
  type: LinkType
  reason?: string
  status?: LinkStatus
}

/** 「関連」は向きがないので、fromId < toId にそろえて同じ組み合わせを1つにする */
function orient(input: LinkInput): { fromId: string; toId: string } {
  if (input.type === 'related' && input.fromId > input.toId) {
    return { fromId: input.toId, toId: input.fromId }
  }
  return { fromId: input.fromId, toId: input.toId }
}

/**
 * 線を保存する。同じ (fromId, toId, type) の線がすでにあれば、新しく作らずに状態と理由を上書きする。
 * （却下済みの組み合わせを、あとから手動でつないだ場合など）
 */
export async function saveLink(input: LinkInput): Promise<Link> {
  if (input.fromId === input.toId) throw new SelfLinkError()
  const { fromId, toId } = orient(input)
  const status = input.status ?? 'accepted'

  return db.transaction('rw', db.memos, db.links, async () => {
    for (const id of [fromId, toId]) {
      if (!(await db.memos.get(id))) throw new MemoNotFoundError(id)
    }
    const existing = await db.links
      .where('fromId')
      .equals(fromId)
      .filter((l) => l.toId === toId && l.type === input.type)
      .first()
    if (existing) {
      const updated: Link = {
        ...existing,
        status,
        reason: input.reason !== undefined ? input.reason.trim() : existing.reason,
      }
      await db.links.put(updated)
      return updated
    }
    const link: Link = {
      id: crypto.randomUUID(),
      fromId,
      toId,
      type: input.type,
      reason: (input.reason ?? '').trim(),
      status,
      createdAt: new Date().toISOString(),
    }
    await db.links.add(link)
    return link
  })
}

/** 「関連」の候補を採用する（手動でつなぐときも同じ） */
export function acceptRelated(aId: string, bId: string, reason?: string): Promise<Link> {
  return saveLink({ fromId: aId, toId: bId, type: 'related', status: 'accepted', reason })
}

/** 「関連」の候補を却下する。却下した組み合わせは二度と候補に出ない */
export function rejectRelated(aId: string, bId: string): Promise<Link> {
  return saveLink({ fromId: aId, toId: bId, type: 'related', status: 'rejected' })
}

/**
 * 線を外す。
 * 「関連」は却下済みに変える（外した組み合わせがまた候補に出てこないように）。ほかの種類は削除する。
 */
export async function removeLink(id: string): Promise<void> {
  await db.transaction('rw', db.links, async () => {
    const link = await db.links.get(id)
    if (!link) return
    if (link.type === 'related') {
      await db.links.put({ ...link, status: 'rejected' })
    } else {
      await db.links.delete(id)
    }
  })
}

export async function updateLinkReason(id: string, reason: string): Promise<void> {
  await db.links.update(id, { reason: reason.trim() })
}

export async function listAllLinks(): Promise<Link[]> {
  return db.links.toArray()
}
