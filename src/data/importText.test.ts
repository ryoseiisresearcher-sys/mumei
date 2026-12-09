import { describe, expect, it } from 'vitest'
import { fileToMemoText, splitPastedText, stripFrontmatter } from './importText'

describe('splitPastedText', () => {
  const text = '寮の朝ごはん\n  \n夜ふかし\r\n授業のノート\n\n\n'

  it('1行＝1メモ（空の行・空白だけの行は無視）', () => {
    expect(splitPastedText(text, 'line')).toEqual(['寮の朝ごはん', '夜ふかし', '授業のノート'])
  })

  it('空行で区切る（中の改行は残す。全角スペースだけの行も空行とみなす）', () => {
    const blocks = '1つ目の\nメモ\n\n2つ目\n　\n3つ目\r\n\r\n'
    expect(splitPastedText(blocks, 'blank')).toEqual(['1つ目の\nメモ', '2つ目', '3つ目'])
  })

  it('空なら何もない', () => {
    expect(splitPastedText(' \n\n ', 'line')).toEqual([])
    expect(splitPastedText('', 'blank')).toEqual([])
  })
})

describe('stripFrontmatter / fileToMemoText', () => {
  it('先頭の frontmatter を取り除く', () => {
    const md = '---\ntitle: メモ\ntags: [a]\n---\n本文の1行目\n2行目\n'
    expect(stripFrontmatter(md)).toBe('本文の1行目\n2行目\n')
    expect(fileToMemoText(md)).toBe('本文の1行目\n2行目')
  })

  it('BOM や CRLF があっても取り除ける', () => {
    expect(fileToMemoText('﻿---\r\na: 1\r\n---\r\n本文')).toBe('本文')
  })

  it('frontmatter がなければそのまま。途中の --- は消さない', () => {
    expect(fileToMemoText('本文\n---\n続き')).toBe('本文\n---\n続き')
  })

  it('frontmatter だけのファイルは null', () => {
    expect(fileToMemoText('---\na: 1\n---\n')).toBeNull()
    expect(fileToMemoText('   ')).toBeNull()
  })
})
