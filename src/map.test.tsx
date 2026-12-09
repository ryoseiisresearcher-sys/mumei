// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { SAMPLE_LINKS, SAMPLE_MEMOS } from './data/sample'
import { insertSample } from './db/dataOps'
import { db } from './db/db'
import { createMemo } from './db/memos'

// jsdom では canvas を描けないので、Cytoscape は偽物に差し替えて、渡された点と線だけを確かめる
const cyMock = vi.hoisted(() => {
  const handlers: Record<string, (e: { target: unknown }) => void> = {}
  const instance = {
    on: vi.fn((event: string, selectorOrFn: unknown, fn?: unknown) => {
      handlers[typeof selectorOrFn === 'string' ? `${event}:${selectorOrFn}` : event] = (fn ??
        selectorOrFn) as (e: { target: unknown }) => void
    }),
    destroy: vi.fn(),
    fit: vi.fn(),
    zoom: vi.fn(() => 1),
    center: vi.fn(),
    layout: vi.fn(() => ({ one: vi.fn(), run: vi.fn() })),
  }
  return { instance, handlers, factory: vi.fn((_options: unknown) => instance) }
})
vi.mock('cytoscape', () => ({ default: cyMock.factory }))

function lastElements() {
  const options = cyMock.factory.mock.calls.at(-1)![0] as {
    elements: { data: { id: string; source?: string; type?: string } }[]
  }
  const nodes = options.elements.filter((e) => e.data.source === undefined)
  const edges = options.elements.filter((e) => e.data.source !== undefined)
  return { nodes, edges }
}

beforeEach(async () => {
  await db.memos.clear()
  await db.links.clear()
  cyMock.factory.mockClear()
  // 前のテストで登録されたイベントが残っていると、消えた画面に向けて押してしまう
  for (const key of Object.keys(cyMock.handlers)) delete cyMock.handlers[key]
  window.location.hash = '#/map'
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('段階5：つながりマップ（画面）', () => {
  it('つながりのあるメモを点、採用済みの線を線として描く。つながりのないメモは数だけ出す', async () => {
    await insertSample()
    await createMemo('ひとりぼっちのメモ')
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'つながりマップ' })).toBeTruthy()
    await waitFor(() => expect(cyMock.factory).toHaveBeenCalled())
    const { nodes, edges } = lastElements()
    expect(edges).toHaveLength(SAMPLE_LINKS.length)
    const connectedKeys = new Set(SAMPLE_LINKS.flatMap((l) => [l.from, l.to]))
    expect(nodes).toHaveLength(connectedKeys.size)
    const hidden = SAMPLE_MEMOS.length + 1 - connectedKeys.size
    expect(screen.getByText(`つながりのないメモ ${hidden}件は表示していません。`)).toBeTruthy()
  })

  it('「つながっていないメモも表示する」で、すべてのメモが点になる', async () => {
    await insertSample()
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByLabelText('つながっていないメモも表示する'))
    await waitFor(() => expect(lastElements().nodes).toHaveLength(SAMPLE_MEMOS.length))
  })

  it('凡例と、文字で読めるつながりの一覧がある（色だけに頼らない）', async () => {
    await insertSample()
    render(<App />)
    const legend = await screen.findByLabelText('凡例')
    for (const label of ['関連', '具体化', '抽象化', '構造化', 'メモ', '問い', '上位の問い', '作品のタネ']) {
      expect(within(legend).getByText(label)).toBeTruthy()
    }
    expect(screen.getByText(`つながりを文字で見る（${SAMPLE_LINKS.length}本）`)).toBeTruthy()
    expect(screen.getAllByText('（理由：どちらも夜ふかしと朝の話）').length).toBeGreaterThan(0)
  })

  it('線を押すと、つながりの種類と理由が出る。点を押すとメモが開く', async () => {
    await insertSample()
    render(<App />)
    await waitFor(() => expect(cyMock.handlers['tap:edge']).toBeTruthy())
    const related = (await db.links.toArray()).find((l) => l.reason === 'どちらも夜ふかしと朝の話')!

    act(() => cyMock.handlers['tap:edge']({ target: { id: () => related.id } }))
    expect(await screen.findByText('関連のつながり')).toBeTruthy()
    expect(screen.getByText('理由：どちらも夜ふかしと朝の話')).toBeTruthy()

    act(() => cyMock.handlers['tap:node']({ target: { id: () => related.fromId } }))
    await waitFor(() => expect(window.location.hash).toBe(`#/memo/${related.fromId}`))
  })

  it('つながりがないときは、作り方を案内する', async () => {
    await createMemo('メモ')
    render(<App />)
    expect(await screen.findByText(/まだつながりがありません/)).toBeTruthy()
    expect(cyMock.factory).not.toHaveBeenCalled()
  })
})
