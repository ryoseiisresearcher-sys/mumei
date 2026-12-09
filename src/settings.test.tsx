// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { parseBackup, toBackup } from './data/backup'
import { SAMPLE_MEMOS } from './data/sample'
import { db } from './db/db'
import { createMemo } from './db/memos'

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
  window.location.hash = '#/settings'
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})


describe('段階4：取り込み（画面）', () => {
  it('貼り付けたテキストを、分け方を選んで取り込める（取り込む前に件数と先頭が見える）', async () => {
    const user = userEvent.setup()
    render(<App />)
    const s = await screen.findByRole('region', { name: 'テキストを貼り付けて取り込む' })

    await user.type(within(s).getByLabelText('取り込むテキスト'), '寮の朝ごはん{Enter}夜ふかし{Enter}{Enter}授業のノート')
    expect(within(s).getByRole('button', { name: '3件を取り込む' })).toBeTruthy()
    expect(within(s).getByText('寮の朝ごはん')).toBeTruthy()

    await user.click(within(s).getByLabelText('空行で区切る'))
    expect(within(s).getByRole('button', { name: '2件を取り込む' })).toBeTruthy()

    await user.click(within(s).getByLabelText('1行＝1メモ'))
    await user.click(within(s).getByRole('button', { name: '3件を取り込む' }))
    expect(await within(s).findByText('3件取り込みました。ホームで見られます。')).toBeTruthy()
    const memos = await db.memos.toArray()
    expect(memos.map((m) => m.text).sort()).toEqual(['夜ふかし', '寮の朝ごはん', '授業のノート'].sort())
    expect(memos.every((m) => m.source === 'imported')).toBe(true)
  })

  it('.md / .txt ファイルを1ファイル＝1メモで取り込める（frontmatter と空のファイルは除く）', async () => {
    const user = userEvent.setup()
    render(<App />)
    const s = await screen.findByRole('region', { name: 'ファイルから取り込む' })

    await user.upload(within(s).getByLabelText('ファイルを選ぶ（複数可）'), [
      new File(['---\ntags: [a]\n---\n本文A'], 'a.md', { type: 'text/markdown' }),
      new File(['本文B'], 'b.txt', { type: 'text/plain' }),
      new File(['   '], 'c.txt', { type: 'text/plain' }),
    ])
    await user.click(await within(s).findByRole('button', { name: '2件を取り込む' }))

    expect(await within(s).findByText('2件取り込みました。ホームで見られます。')).toBeTruthy()
    expect((await db.memos.toArray()).map((m) => m.text).sort()).toEqual(['本文A', '本文B'])
  })
})

describe('段階4：サンプル（画面）', () => {
  it('サンプルを入れて、サンプルだけ消せる（自分のメモは残る）', async () => {
    await createMemo('自分のメモ')
    const user = userEvent.setup()
    render(<App />)
    const s = await screen.findByRole('region', { name: 'サンプルデータ' })

    await user.click(within(s).getByRole('button', { name: 'サンプルを入れる' }))
    expect(await within(s).findByText('サンプルを入れました。ホームで見られます。')).toBeTruthy()
    expect(await db.memos.count()).toBe(SAMPLE_MEMOS.length + 1)
    await waitFor(() => {
      expect((within(s).getByRole('button', { name: 'サンプルを入れる' }) as HTMLButtonElement).disabled).toBe(true)
    })

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await user.click(within(s).getByRole('button', { name: 'サンプルだけ消す' }))
    expect(await within(s).findByText(`サンプルのメモ${SAMPLE_MEMOS.length}件を削除しました。`)).toBeTruthy()
    expect((await db.memos.toArray()).map((m) => m.text)).toEqual(['自分のメモ'])
  })

  it('ホームが空のとき「サンプルを入れてみる」で、すぐに試せる', async () => {
    window.location.hash = '#/'
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'サンプルを入れてみる' }))
    expect(await screen.findByText(`メモ（${SAMPLE_MEMOS.length}件）`)).toBeTruthy()
  })
})

describe('段階4：書き出し・復元・全削除（画面）', () => {
  it('JSON で書き出すと、復元できる形のファイルがダウンロードされる', async () => {
    await createMemo('書き出すメモ')
    let blob: Blob | undefined
    URL.createObjectURL = vi.fn((b: Blob) => {
      blob = b
      return 'blob:test'
    }) as typeof URL.createObjectURL
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const user = userEvent.setup()
    render(<App />)

    const s = await screen.findByRole('region', { name: '書き出し' })
    await user.click(within(s).getByRole('button', { name: 'JSON で書き出す（バックアップ）' }))

    expect(await within(s).findByText('メモ1件を書き出しました。')).toBeTruthy()
    expect(click).toHaveBeenCalled()
    const backup = parseBackup(await blob!.text())
    expect(backup.memos.map((m) => m.text)).toEqual(['書き出すメモ'])
  })

  it('バックアップのファイルを選ぶと、確認してから今のデータを置き換える', async () => {
    await createMemo('今あるメモ')
    const json = JSON.stringify(
      toBackup(
        [
          {
            id: 'b1',
            text: 'バックアップのメモ',
            kind: 'memo',
            source: 'typed',
            createdAt: '2026-12-10T00:00:00.000Z',
            updatedAt: '2026-12-10T00:00:00.000Z',
          },
        ],
        [],
      ),
    )
    const user = userEvent.setup()
    render(<App />)
    const s = await screen.findByRole('region', { name: 'バックアップから復元' })

    await user.upload(
      within(s).getByLabelText('バックアップのファイルを選ぶ'),
      new File([json], 'backup.json', { type: 'application/json' }),
    )
    expect(await within(s).findByText(/メモ1件、つながり0本/)).toBeTruthy()

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await user.click(within(s).getByRole('button', { name: '置き換えて復元する' }))
    expect(await within(s).findByText('復元しました（メモ1件）。')).toBeTruthy()
    expect((await db.memos.toArray()).map((m) => m.text)).toEqual(['バックアップのメモ'])
  })

  it('形のおかしいファイルは、理由を出して読み込まない', async () => {
    await createMemo('今あるメモ')
    const user = userEvent.setup()
    render(<App />)
    const s = await screen.findByRole('region', { name: 'バックアップから復元' })
    await user.upload(
      within(s).getByLabelText('バックアップのファイルを選ぶ'),
      new File(['{"format":"other"}'], 'x.json', { type: 'application/json' }),
    )
    expect(await within(s).findByRole('alert')).toBeTruthy()
    expect(within(s).getByText(/このアプリで書き出したバックアップではないようです/)).toBeTruthy()
    expect(await db.memos.count()).toBe(1)
  })

  it('全削除は確認つき（キャンセルなら消えない）', async () => {
    await createMemo('メモ1')
    await createMemo('メモ2')
    const user = userEvent.setup()
    render(<App />)
    const s = await screen.findByRole('region', { name: 'すべてのデータを削除' })
    const button = within(s).getByRole('button', { name: 'すべてのデータを削除する' })
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await user.click(button)
    expect(confirm.mock.calls[0][0]).toContain('すべてのメモ（2件）')
    expect(await db.memos.count()).toBe(2)

    confirm.mockReturnValue(true)
    await user.click(button)
    expect(await within(s).findByText('すべてのデータを削除しました。')).toBeTruthy()
    expect(await db.memos.count()).toBe(0)
  })
})

