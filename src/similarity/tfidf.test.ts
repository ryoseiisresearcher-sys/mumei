import { describe, expect, it } from 'vitest'
import { buildVectors, cosine, grams, normalize } from './tfidf'

describe('normalize', () => {
  it('全角英数字を半角・小文字にし、空白と記号を除く', () => {
    expect(normalize('ＡＩ と Ｍｅｍｏ、１２３！？')).toBe('aiとmemo123')
  })

  it('半角カナを全角にそろえる', () => {
    expect(normalize('ﾒﾓ')).toBe('メモ')
  })

  it('記号だけなら空になる', () => {
    expect(normalize('！？… 、。')).toBe('')
  })
})

describe('grams', () => {
  it('2文字ずつ区切る', () => {
    expect(grams('メモ帳')).toEqual(['メモ', 'モ帳'])
  })

  it('1文字ならその1文字、空なら何もない', () => {
    expect(grams('問')).toEqual(['問'])
    expect(grams('')).toEqual([])
  })

  it('サロゲートペアの文字を1文字として数える', () => {
    expect(grams('𠮷野家')).toEqual(['𠮷野', '野家'])
  })
})

function vectorsOf(texts: Record<string, string>) {
  return buildVectors(Object.entries(texts).map(([id, text]) => ({ id, text })))
}

function length(vec: Map<string, number>) {
  return Math.sqrt([...vec.values()].reduce((sum, w) => sum + w * w, 0))
}

describe('buildVectors と cosine', () => {
  it('ベクトルの長さは 1 にそろう（空のメモは空のベクトル）', () => {
    const v = vectorsOf({ a: '寮の朝ごはん', b: '朝ごはんを残す', c: '！！' })
    expect(length(v.get('a')!)).toBeCloseTo(1)
    expect(length(v.get('b')!)).toBeCloseTo(1)
    expect(v.get('c')!.size).toBe(0)
  })

  it('同じ文なら類似度は 1、共通の断片がなければ 0', () => {
    const v = vectorsOf({ a: '朝ごはんを残す', b: '朝ごはんを残す', c: '数学の宿題' })
    expect(cosine(v.get('a')!, v.get('b')!)).toBeCloseTo(1)
    expect(cosine(v.get('a')!, v.get('c')!)).toBe(0)
  })

  it('類似度は対称で、0〜1 におさまる', () => {
    const v = vectorsOf({ a: '寮の朝ごはんは残されやすい', b: '朝ごはんを食べない理由', c: '睡眠と朝' })
    for (const [x, y] of [
      ['a', 'b'],
      ['a', 'c'],
      ['b', 'c'],
    ]) {
      const s = cosine(v.get(x)!, v.get(y)!)
      expect(s).toBeCloseTo(cosine(v.get(y)!, v.get(x)!))
      expect(s).toBeGreaterThanOrEqual(0)
      expect(s).toBeLessThanOrEqual(1 + 1e-9)
    }
  })

  it('話題が近いメモほど類似度が高い', () => {
    const v = vectorsOf({
      target: 'なぜ寮の朝ごはんは残されやすい？',
      near: '寮の朝ごはんを残さず食べるには',
      far: '数学の宿題が終わらない',
    })
    expect(cosine(v.get('target')!, v.get('near')!)).toBeGreaterThan(
      cosine(v.get('target')!, v.get('far')!),
    )
  })

  it('多くのメモに出る断片（idf が小さい）より、珍しい断片の一致を重く見る', () => {
    // 「ノート」はどのメモにも出るが、「睡眠」は target と rare にしか出ない
    const v = vectorsOf({
      target: 'ノート睡眠',
      common: 'ノート宿題',
      rare: '睡眠ノート',
      x: 'ノート数学',
      y: 'ノート英語',
    })
    expect(cosine(v.get('target')!, v.get('rare')!)).toBeGreaterThan(
      cosine(v.get('target')!, v.get('common')!),
    )
  })
})
