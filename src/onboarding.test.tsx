// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { SAMPLE_MEMOS } from './data/sample'
import { db } from './db/db'
import { ONBOARDED_KEY, resetOnboardingForTest } from './onboarding'

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
  window.localStorage.removeItem(ONBOARDED_KEY)
  resetOnboardingForTest()
  window.location.hash = '#/'
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.localStorage.setItem(ONBOARDED_KEY, '1')
  resetOnboardingForTest()
})

describe('段階5：初回の説明（画面）', () => {
  it('初めて開くと出て、カードを順に進められる。最後に「自分のメモから始める」で閉じ、二度と出ない', async () => {
    const user = userEvent.setup()
    render(<App />)

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeTruthy()
    expect(screen.getByRole('heading', { name: '書いたメモが、自然に戻ってくる' })).toBeTruthy()
    expect(screen.getByText('1 / 5')).toBeTruthy()

    for (const title of ['問いを広げる（具体化）', 'まとめる（抽象化）', '作品のタネにする（構造化）', 'メモは、この端末の中だけに']) {
      await user.click(screen.getByRole('button', { name: '次へ' }))
      expect(screen.getByRole('heading', { name: title })).toBeTruthy()
    }
    await user.click(screen.getByRole('button', { name: 'もどる' }))
    expect(screen.getByRole('heading', { name: '作品のタネにする（構造化）' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '次へ' }))

    await user.click(screen.getByRole('button', { name: '自分のメモから始める' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(window.localStorage.getItem(ONBOARDED_KEY)).toBe('1')

    cleanup()
    resetOnboardingForTest()
    render(<App />)
    expect(await screen.findByLabelText('新しいメモ')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('スキップできる', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'スキップ' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('最後のカードの「サンプルで試してみる」で、サンプルが入って閉じる', async () => {
    const user = userEvent.setup()
    render(<App />)
    for (let i = 0; i < 4; i++) await user.click(await screen.findByRole('button', { name: '次へ' }))
    await user.click(screen.getByRole('button', { name: 'サンプルで試してみる' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByText(`メモ（${SAMPLE_MEMOS.length}件）`)).toBeTruthy()
  })

  it('設定の「使い方をもう一度見る」で、また見られる', async () => {
    window.localStorage.setItem(ONBOARDED_KEY, '1')
    resetOnboardingForTest()
    window.location.hash = '#/settings'
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(await screen.findByRole('button', { name: '使い方をもう一度見る' }))
    expect(await screen.findByRole('dialog')).toBeTruthy()
  })
})
