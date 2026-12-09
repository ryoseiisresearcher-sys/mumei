// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { db } from './db/db'
import { acceptRelated } from './db/links'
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

describe('段階3：具体化（画面）', () => {
  it('メモ詳細で派生する問いを書くと、問いのメモができて具体化の線でつながる', async () => {
    const parent = await createMemo('寮の朝ごはん')
    window.location.hash = `#/memo/${parent.id}`
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: '問いを広げる（具体化）' }))
    const input = screen.getByLabelText('このメモから派生する問い（1行に1つ）') as HTMLTextAreaElement

    // ヒントを押すと書き出しが入る
    await user.click(screen.getByRole('button', { name: 'なぜ〜？' }))
    expect(input.value).toBe('なぜ？')
    await user.click(screen.getByRole('button', { name: '〜とは？' }))
    expect(input.value).toBe('なぜ？\nとは？')

    await user.clear(input)
    await user.type(input, 'なぜ残される？{Enter}どうすれば食べる？')
    await user.click(screen.getByRole('button', { name: '2つの問いを保存する' }))

    expect(await screen.findByText(/問いを2つ追加しました/)).toBeTruthy()
    const linksSection = screen.getByRole('region', { name: 'つながり' })
    await waitFor(() => {
      expect(within(linksSection).getAllByText('派生した問い（具体化）')).toHaveLength(2)
    })
    const questions = await db.memos.where('kind').equals('question').toArray()
    expect(questions.map((m) => m.text).sort()).toEqual(['どうすれば食べる？', 'なぜ残される？'])
  })
})

describe('段階3：選択モードと抽象化（画面）', () => {
  it('2つ選んで「まとめる」と、上位の問いができて抽象化の線でつながる', async () => {
    await createMemo('ノートを見返さない')
    await createMemo('メモを見返さない')
    await createMemo('数学の宿題')
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: '選ぶ' }))
    const bar = screen.getByRole('region', { name: '選んだメモの操作' })
    const abstractButton = within(bar).getByRole('button', { name: 'まとめる（抽象化）' })

    await user.click(screen.getByRole('checkbox', { name: /ノートを見返さない/ }))
    expect(within(bar).getByText('1件選択中')).toBeTruthy()
    expect((abstractButton as HTMLButtonElement).disabled).toBe(true)

    await user.click(screen.getByRole('checkbox', { name: /メモを見返さない/ }))
    expect((abstractButton as HTMLButtonElement).disabled).toBe(false)
    await user.click(abstractButton)

    expect(await screen.findByRole('heading', { name: 'まとめる（抽象化）' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '選んだメモ（2件）' })).toBeTruthy()
    await user.type(screen.getByLabelText('上位の問い'), '人はなぜ書いたものを見返さないのか？')
    await user.click(screen.getByRole('button', { name: '上位の問いを保存する' }))

    // 保存が終わると、できた上位の問いの詳細に移る
    await screen.findByRole('button', { name: '編集する' })
    expect(window.location.hash).toMatch(/^#\/memo\//)
    expect(document.querySelector('.memo-detail-text')?.textContent).toBe(
      '人はなぜ書いたものを見返さないのか？',
    )
    const linksSection = screen.getByRole('region', { name: 'つながり' })
    await waitFor(() => {
      expect(within(linksSection).getAllByText('まとめたメモ（抽象化）')).toHaveLength(2)
    })
  })

  it('選択モードを「やめる」と、カードは普通のリンクにもどる', async () => {
    await createMemo('メモA')
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: '選ぶ' }))
    await user.click(screen.getByRole('checkbox', { name: /メモA/ }))
    await user.click(screen.getByRole('button', { name: 'やめる' }))
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByRole('link', { name: /メモA/ })).toBeTruthy()
  })
})

describe('段階3：構造化と作品のタネ（画面）', () => {
  it('メモ詳細から始めると、つながっているメモが選ばれた状態になり、選び直してタネを保存できる', async () => {
    const a = await createMemo('寮の朝ごはんは残されやすい')
    const b = await createMemo('残りを減らしたい')
    await acceptRelated(a.id, b.id)
    window.location.hash = `#/memo/${a.id}`
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: '作品のタネにする（構造化）' }))
    expect(await screen.findByRole('heading', { name: '選んだメモ（2件）' })).toBeTruthy()

    // 選び直す（1つ外す）
    await user.click(screen.getByRole('button', { name: '「残りを減らしたい」を外す' }))
    expect(screen.getByRole('heading', { name: '選んだメモ（1件）' })).toBeTruthy()

    const save = screen.getByRole('button', { name: '作品のタネを保存する' }) as HTMLButtonElement
    expect(save.disabled).toBe(true) // 作品案がまだ空
    await user.type(screen.getByLabelText('作品案（必須）'), '朝ごはんの残りを見える化するアプリ')
    await user.type(screen.getByLabelText('最初の一歩'), '1週間、残りを記録する')
    await user.click(save)

    // タネの詳細
    expect(await screen.findByText('作品案')).toBeTruthy()
    expect(screen.getByText('朝ごはんの残りを見える化するアプリ')).toBeTruthy()
    expect(screen.getByText('1週間、残りを記録する')).toBeTruthy()
    expect(screen.getAllByText('（未記入）')).toHaveLength(2)

    // タネ一覧
    await user.click(screen.getByRole('link', { name: '作品のタネ' }))
    expect(await screen.findByRole('heading', { name: '作品のタネ（1件）' })).toBeTruthy()
    const card = document.querySelector('.seed-card') as HTMLElement
    expect(within(card).getByRole('link', { name: '朝ごはんの残りを見える化するアプリ' })).toBeTruthy()
    expect(within(card).getByRole('link', { name: '寮の朝ごはんは残されやすい' })).toBeTruthy()
    expect(within(card).queryByText('残りを減らしたい')).toBeNull()
  })

  it('作品のタネは4つの欄を編集できる', async () => {
    const a = await createMemo('もとのメモ')
    window.location.hash = `#/structure/${a.id}`
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText('作品案（必須）'), '最初の作品案')
    await user.click(screen.getByRole('button', { name: '作品のタネを保存する' }))

    await user.click(await screen.findByRole('button', { name: '編集する' }))
    const idea = screen.getByLabelText('作品案（必須）')
    await user.clear(idea)
    await user.type(idea, '直した作品案')
    await user.type(screen.getByLabelText('使えそうな技術'), 'スマホのカメラ')
    await user.click(screen.getByRole('button', { name: '保存する' }))

    await screen.findByRole('button', { name: '編集する' })
    expect(screen.getByText('直した作品案')).toBeTruthy()
    expect(screen.getByText('スマホのカメラ')).toBeTruthy()
  })

  it('タネがないときは、作り方の案内を出す', async () => {
    window.location.hash = '#/seeds'
    render(<App />)
    expect(await screen.findByText('まだ作品のタネはありません。')).toBeTruthy()
  })
})
