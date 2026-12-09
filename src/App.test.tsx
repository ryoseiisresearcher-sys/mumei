// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { db } from './db/db'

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

describe('段階1：メモの作成・一覧・編集・削除（画面）', () => {
  it('書いて保存すると一覧に出て、開いて編集・削除できる', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByText(/まだメモがありません/)).toBeTruthy()

    // 作成
    const input = screen.getByLabelText('新しいメモ')
    const saveButton = screen.getByRole('button', { name: '保存する' })
    expect((saveButton as HTMLButtonElement).disabled).toBe(true)
    await user.type(input, '   ')
    expect((saveButton as HTMLButtonElement).disabled).toBe(true)
    await user.clear(input)
    await user.type(input, 'なぜ寮の朝ごはんは残されやすい？')
    await user.click(saveButton)

    expect(await screen.findByText('保存しました')).toBeTruthy()
    expect(await screen.findByText('メモ（1件）')).toBeTruthy()
    expect((input as HTMLTextAreaElement).value).toBe('')

    // 詳細を開く
    const listSection = screen.getByRole('region', { name: 'メモ（1件）' })
    await user.click(within(listSection).getByText('なぜ寮の朝ごはんは残されやすい？'))
    expect(await screen.findByRole('button', { name: '編集する' })).toBeTruthy()
    expect(window.location.hash).toMatch(/^#\/memo\//)

    // 編集
    await user.click(screen.getByRole('button', { name: '編集する' }))
    const editor = screen.getByLabelText('メモの本文')
    await user.clear(editor)
    await user.type(editor, 'どうすれば朝ごはんを残さず食べられる？')
    await user.click(screen.getByRole('button', { name: '保存する' }))
    // 保存が終わると編集欄が閉じて「編集する」ボタンが戻る
    await screen.findByRole('button', { name: '編集する' })
    expect(screen.queryByLabelText('メモの本文')).toBeNull()
    expect(document.querySelector('.memo-detail-text')?.textContent).toBe(
      'どうすれば朝ごはんを残さず食べられる？',
    )
    expect(screen.getByText(/更新/)).toBeTruthy()

    // 削除（確認ダイアログで「OK」）
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: '削除する' }))
    expect(await screen.findByText(/まだメモがありません/)).toBeTruthy()
    expect(await db.memos.count()).toBe(0)
  })

  it('削除の確認で「キャンセル」すると消えない', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText('新しいメモ'), '残るメモ')
    await user.click(screen.getByRole('button', { name: '保存する' }))
    await user.click(await screen.findByText('残るメモ'))

    vi.spyOn(window, 'confirm').mockReturnValue(false)
    await user.click(await screen.findByRole('button', { name: '削除する' }))

    expect(screen.getByText('残るメモ')).toBeTruthy()
    expect(await db.memos.count()).toBe(1)
  })

  it('Ctrl + Enter でも保存できる', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText('新しいメモ'), 'ショートカットで保存')
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(await screen.findByText('メモ（1件）')).toBeTruthy()
  })

  it('ないメモの URL を開くと「見つかりません」と出る', async () => {
    window.location.hash = '#/memo/no-such-id'
    render(<App />)
    expect(await screen.findByText('メモが見つかりません')).toBeTruthy()
  })
})
