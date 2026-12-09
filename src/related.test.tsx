// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { db } from './db/db'
import { createMemo } from './db/memos'

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
  window.location.hash = '#/'
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

async function writeMemo(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(await screen.findByLabelText('新しいメモ'), text)
  await user.click(screen.getByRole('button', { name: '保存する' }))
}

describe('段階2：似ているメモの候補（画面）', () => {
  it('保存すると似ている過去メモが候補に出て、「つなぐ」で線ができる', async () => {
    await createMemo('寮の朝ごはんを残さず食べるには')
    await createMemo('数学の宿題が終わらない')
    const user = userEvent.setup()
    render(<App />)

    await writeMemo(user, 'なぜ寮の朝ごはんは残されやすい？')

    const panel = await screen.findByRole('region', {
      name: '「なぜ寮の朝ごはんは残されやすい？」に似ているメモ',
    })
    expect(within(panel).getByText('寮の朝ごはんを残さず食べるには')).toBeTruthy()
    expect(within(panel).queryByText('数学の宿題が終わらない')).toBeNull()
    expect(within(panel).getByText(/一致度 \d+%/)).toBeTruthy()

    await user.click(within(panel).getByRole('button', { name: /とつなぐ$/ }))

    expect(await within(panel).findByText('つなぎました')).toBeTruthy()
    await waitFor(() => {
      expect(within(panel).queryByText('寮の朝ごはんを残さず食べるには')).toBeNull()
    })
    expect(await screen.findAllByText('つながり 1件')).toHaveLength(2)
    const links = await db.links.toArray()
    expect(links).toHaveLength(1)
    expect(links[0]).toMatchObject({ type: 'related', status: 'accepted' })
  })

  it('「関係ない」で却下すると、その組み合わせは二度と候補に出ない', async () => {
    await createMemo('寮の朝ごはんを残さず食べるには')
    const user = userEvent.setup()
    render(<App />)

    await writeMemo(user, 'なぜ寮の朝ごはんは残されやすい？')
    const panel = await screen.findByRole('region', { name: /に似ているメモ$/ })
    await user.click(within(panel).getByRole('button', { name: /は関係ない$/ }))
    expect(await within(panel).findByText('候補から外しました')).toBeTruthy()

    // 詳細を開いても、候補には出ない
    const list = screen.getByRole('region', { name: 'メモ（2件）' })
    await user.click(within(list).getByText('なぜ寮の朝ごはんは残されやすい？'))
    expect(await screen.findByText('今のところ、似ているメモは見つかっていません。')).toBeTruthy()
    expect((await db.links.toArray())[0]).toMatchObject({ type: 'related', status: 'rejected' })
  })

  it('似ているメモがなければ、候補は出ない', async () => {
    await createMemo('数学の宿題が終わらない')
    const user = userEvent.setup()
    render(<App />)
    await writeMemo(user, '寮の朝ごはん')
    expect(await screen.findByText('保存しました')).toBeTruthy()
    expect(screen.queryByRole('region', { name: /に似ているメモ$/ })).toBeNull()
  })
})

describe('段階2：手動でつなぐ・理由・線を外す（画面）', () => {
  it('検索して手動でつなぎ、理由を書いて、線を外せる', async () => {
    const a = await createMemo('寮の朝ごはん')
    await createMemo('数学の宿題が終わらない')
    window.location.hash = `#/memo/${a.id}`
    const user = userEvent.setup()
    render(<App />)

    const linksSection = await screen.findByRole('region', { name: 'つながり' })
    expect(within(linksSection).getByText('まだつながりはありません。')).toBeTruthy()

    // 手動でつなぐ
    await user.click(within(linksSection).getByRole('button', { name: '手動でつなぐ' }))
    await user.type(within(linksSection).getByLabelText('つなぐメモを探す'), '数学')
    await user.click(within(linksSection).getByRole('button', { name: /数学の宿題が終わらない/ }))
    expect(await within(linksSection).findByText('関連するメモ')).toBeTruthy()
    expect(within(linksSection).getByText('数学の宿題が終わらない')).toBeTruthy()

    // 理由を書く
    await user.click(within(linksSection).getByRole('button', { name: '理由を書く' }))
    await user.type(within(linksSection).getByLabelText('つながりの理由'), 'どちらも寮での生活の話')
    await user.click(within(linksSection).getByRole('button', { name: '保存する' }))
    expect(await within(linksSection).findByText('理由：どちらも寮での生活の話')).toBeTruthy()

    // 線を外す（確認で「OK」）→ 却下済みになり、候補にも出ない
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await user.click(within(linksSection).getByRole('button', { name: '線を外す' }))
    expect(await within(linksSection).findByText('まだつながりはありません。')).toBeTruthy()
    expect((await db.links.toArray())[0]).toMatchObject({ status: 'rejected' })
  })

  it('手動でつなぐ候補には、自分自身とつながり済みのメモは出ない', async () => {
    const a = await createMemo('メモA')
    await createMemo('メモB')
    window.location.hash = `#/memo/${a.id}`
    const user = userEvent.setup()
    render(<App />)

    const linksSection = await screen.findByRole('region', { name: 'つながり' })
    await user.click(within(linksSection).getByRole('button', { name: '手動でつなぐ' }))
    expect(within(linksSection).queryByRole('button', { name: /メモA/ })).toBeNull()
    await user.click(within(linksSection).getByRole('button', { name: /メモB/ }))
    await user.click(await within(linksSection).findByRole('button', { name: '手動でつなぐ' }))
    expect(within(linksSection).getByText('つなげるメモが見つかりません。')).toBeTruthy()
  })
})
