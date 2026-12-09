import { describe, expect, it } from 'vitest'
import { APP_NAME } from './config'

// 段階0：テストの仕組みが動くことを確かめるための最小のテスト。
describe('config', () => {
  it('アプリ名が空でない', () => {
    expect(APP_NAME.length).toBeGreaterThan(0)
  })
})
