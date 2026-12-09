// 取り込み（docs/spec.md §6-E）。保存はしない、文字の処理だけ。

export type SplitMode = 'line' | 'blank'

/**
 * 貼り付けたテキストをメモごとに分ける。
 * - line：1行＝1メモ
 * - blank：空行で区切る（1つのメモの中の改行は残す）
 * 空の行・空白だけの塊は無視する。
 */
export function splitPastedText(text: string, mode: SplitMode): string[] {
  const normalized = text.replace(/\r\n?/g, '\n')
  const parts = mode === 'line' ? normalized.split('\n') : normalized.split(/\n[ \t　]*\n/)
  return parts.map((part) => part.trim()).filter((part) => part !== '')
}

/** Markdown の先頭の frontmatter（--- で囲まれた部分）を取り除く */
export function stripFrontmatter(markdown: string): string {
  const text = markdown.replace(/^﻿/, '').replace(/\r\n?/g, '\n')
  const match = /^---\n[\s\S]*?\n---[ \t]*(\n|$)/.exec(text)
  return match ? text.slice(match[0].length) : text
}

/** 1ファイル＝1メモにするときの本文。空なら null */
export function fileToMemoText(content: string): string | null {
  const text = stripFrontmatter(content).trim()
  return text === '' ? null : text
}
