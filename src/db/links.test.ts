import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import {
  acceptRelated,
  rejectRelated,
  removeLink,
  saveLink,
  SelfLinkError,
  updateLinkReason,
} from './links'
import { createMemo, MemoNotFoundError } from './memos'

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
})

async function twoMemos() {
  const a = await createMemo('A')
  const b = await createMemo('B')
  // 「関連」の向きの正規化を確かめやすいよう、id の大小を決めておく
  return a.id < b.id ? { small: a, large: b } : { small: b, large: a }
}

describe('saveLink', () => {
  it('「関連」は向きがないので fromId < toId にそろえる', async () => {
    const { small, large } = await twoMemos()
    const link = await acceptRelated(large.id, small.id, '  どちらも朝の話  ')
    expect(link.fromId).toBe(small.id)
    expect(link.toId).toBe(large.id)
    expect(link.reason).toBe('どちらも朝の話')
    expect(link.status).toBe('accepted')
  })

  it('「関連」以外は向きをそのまま残す', async () => {
    const { small, large } = await twoMemos()
    const link = await saveLink({ fromId: large.id, toId: small.id, type: 'concretize' })
    expect(link.fromId).toBe(large.id)
    expect(link.toId).toBe(small.id)
  })

  it('同じ組み合わせ・同じ種類の線は2本作らず、上書きする', async () => {
    const { small, large } = await twoMemos()
    await rejectRelated(small.id, large.id)
    const accepted = await acceptRelated(large.id, small.id)
    expect(await db.links.count()).toBe(1)
    expect(accepted.status).toBe('accepted')
  })

  it('種類が違えば、同じ組み合わせでも別の線になる', async () => {
    const { small, large } = await twoMemos()
    await saveLink({ fromId: small.id, toId: large.id, type: 'related' })
    await saveLink({ fromId: small.id, toId: large.id, type: 'concretize' })
    expect(await db.links.count()).toBe(2)
  })

  it('理由を省略して上書きしたときは、前の理由を残す', async () => {
    const { small, large } = await twoMemos()
    await acceptRelated(small.id, large.id, '前の理由')
    const again = await acceptRelated(small.id, large.id)
    expect(again.reason).toBe('前の理由')
  })

  it('同じメモどうしはつなげない', async () => {
    const { small } = await twoMemos()
    await expect(acceptRelated(small.id, small.id)).rejects.toBeInstanceOf(SelfLinkError)
  })

  it('ないメモとはつなげない', async () => {
    const { small } = await twoMemos()
    await expect(acceptRelated(small.id, 'no-such-id')).rejects.toBeInstanceOf(MemoNotFoundError)
    expect(await db.links.count()).toBe(0)
  })
})

describe('removeLink', () => {
  it('「関連」は却下済みに変える（また候補に出ないように）', async () => {
    const { small, large } = await twoMemos()
    const link = await acceptRelated(small.id, large.id)
    await removeLink(link.id)
    expect((await db.links.get(link.id))?.status).toBe('rejected')
  })

  it('ほかの種類は削除する', async () => {
    const { small, large } = await twoMemos()
    const link = await saveLink({ fromId: small.id, toId: large.id, type: 'abstract' })
    await removeLink(link.id)
    expect(await db.links.get(link.id)).toBeUndefined()
  })
})

describe('updateLinkReason', () => {
  it('理由を書き換える（前後の空白は除く）', async () => {
    const { small, large } = await twoMemos()
    const link = await acceptRelated(small.id, large.id)
    await updateLinkReason(link.id, '  同じ寮の話  ')
    expect((await db.links.get(link.id))?.reason).toBe('同じ寮の話')
  })
})
