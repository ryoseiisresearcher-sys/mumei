// 書き出し（JSON / Markdown）と、JSON からの復元のための形のチェック（docs/spec.md F9）

import type { Link, LinkStatus, LinkType, Memo, MemoKind, MemoSource } from '../db/types'
import { formatDateTime } from '../format'
import { KIND_LABELS, LINK_TYPE_LABELS } from '../labels'

export const BACKUP_FORMAT = 'mumei'
export const BACKUP_VERSION = 1

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exportedAt: string
  memos: Memo[]
  links: Link[]
}

export class BackupFormatError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupFormatError'
  }
}

export function toBackup(memos: Memo[], links: Link[], now = new Date()): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    memos,
    links,
  }
}

const KINDS: MemoKind[] = ['memo', 'question', 'abstract', 'seed']
const SOURCES: MemoSource[] = ['typed', 'imported', 'sample']
const LINK_TYPES: LinkType[] = ['concretize', 'abstract', 'related', 'structure']
const STATUSES: LinkStatus[] = ['accepted', 'rejected']

type Json = Record<string, unknown>

function isObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isString(v: unknown): v is string {
  return typeof v === 'string'
}

function isDateString(v: unknown): v is string {
  return isString(v) && !Number.isNaN(Date.parse(v))
}

function checkMemo(v: unknown, i: number): Memo {
  const where = `メモ（${i + 1}件目）`
  if (!isObject(v)) throw new BackupFormatError(`${where}の形が正しくありません`)
  if (!isString(v.id) || v.id === '') throw new BackupFormatError(`${where}の id がありません`)
  if (!isString(v.text) || v.text.trim() === '') throw new BackupFormatError(`${where}の本文がありません`)
  if (!KINDS.includes(v.kind as MemoKind)) throw new BackupFormatError(`${where}の種類が正しくありません`)
  if (!SOURCES.includes(v.source as MemoSource)) {
    throw new BackupFormatError(`${where}の出どころが正しくありません`)
  }
  if (!isDateString(v.createdAt) || !isDateString(v.updatedAt)) {
    throw new BackupFormatError(`${where}の日時が正しくありません`)
  }
  const memo: Memo = {
    id: v.id,
    text: v.text,
    kind: v.kind as MemoKind,
    source: v.source as MemoSource,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  }
  if (v.seed !== undefined) {
    const s = v.seed
    if (!isObject(s) || !isString(s.problem) || !isString(s.tech) || !isString(s.firstStep)) {
      throw new BackupFormatError(`${where}の作品のタネの欄が正しくありません`)
    }
    memo.seed = { problem: s.problem, tech: s.tech, firstStep: s.firstStep }
  }
  return memo
}

function checkLink(v: unknown, i: number, memoIds: Set<string>): Link {
  const where = `つながり（${i + 1}本目）`
  if (!isObject(v)) throw new BackupFormatError(`${where}の形が正しくありません`)
  if (!isString(v.id) || v.id === '') throw new BackupFormatError(`${where}の id がありません`)
  if (!isString(v.fromId) || !isString(v.toId) || !memoIds.has(v.fromId) || !memoIds.has(v.toId)) {
    throw new BackupFormatError(`${where}が、ないメモを指しています`)
  }
  if (!LINK_TYPES.includes(v.type as LinkType)) throw new BackupFormatError(`${where}の種類が正しくありません`)
  if (!STATUSES.includes(v.status as LinkStatus)) throw new BackupFormatError(`${where}の状態が正しくありません`)
  if (!isString(v.reason)) throw new BackupFormatError(`${where}の理由が正しくありません`)
  if (!isDateString(v.createdAt)) throw new BackupFormatError(`${where}の日時が正しくありません`)
  return {
    id: v.id,
    fromId: v.fromId,
    toId: v.toId,
    type: v.type as LinkType,
    reason: v.reason,
    status: v.status as LinkStatus,
    createdAt: v.createdAt,
  }
}

/** 書き出した JSON を読み、形を確かめる。おかしなところがあれば BackupFormatError */
export function parseBackup(json: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    throw new BackupFormatError('JSON として読めませんでした')
  }
  if (!isObject(data) || data.format !== BACKUP_FORMAT) {
    throw new BackupFormatError('このアプリで書き出したバックアップではないようです')
  }
  if (data.version !== BACKUP_VERSION) {
    throw new BackupFormatError(`対応していないバージョンです（${String(data.version)}）`)
  }
  if (!Array.isArray(data.memos) || !Array.isArray(data.links)) {
    throw new BackupFormatError('メモかつながりの一覧がありません')
  }
  const memos = data.memos.map(checkMemo)
  const memoIds = new Set(memos.map((m) => m.id))
  if (memoIds.size !== memos.length) throw new BackupFormatError('同じ id のメモが2つ以上あります')
  const links = data.links.map((l, i) => checkLink(l, i, memoIds))
  if (new Set(links.map((l) => l.id)).size !== links.length) {
    throw new BackupFormatError('同じ id のつながりが2つ以上あります')
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: isString(data.exportedAt) ? data.exportedAt : '',
    memos,
    links,
  }
}

function firstLine(text: string, max = 40): string {
  const line = text.split('\n')[0]
  return line.length > max ? line.slice(0, max) + '…' : line
}

/**
 * 人が読むための Markdown（1つのファイル）。採用済みのつながりだけを書く。
 * メモは新しい順。
 */
export function toMarkdown(appName: string, memos: Memo[], links: Link[], now = new Date()): string {
  const byId = new Map(memos.map((m) => [m.id, m]))
  const accepted = links.filter((l) => l.status === 'accepted')
  const sorted = [...memos].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const out: string[] = [
    `# ${appName} の書き出し`,
    '',
    `- 書き出した日時：${formatDateTime(now.toISOString())}`,
    `- メモ ${memos.length}件／つながり ${accepted.length}本`,
  ]

  for (const memo of sorted) {
    out.push('', '---', '', `## ${firstLine(memo.text)}`, '')
    out.push(`- 種類：${KIND_LABELS[memo.kind]}`, `- 作成：${formatDateTime(memo.createdAt)}`, '')
    if (memo.kind === 'seed') {
      out.push(`**作品案**：${memo.text}`, '')
      out.push(`**解決したい課題**：${memo.seed?.problem || '（未記入）'}`, '')
      out.push(`**使えそうな技術**：${memo.seed?.tech || '（未記入）'}`, '')
      out.push(`**最初の一歩**：${memo.seed?.firstStep || '（未記入）'}`)
    } else {
      out.push(memo.text)
    }
    const mine = accepted.filter((l) => l.fromId === memo.id || l.toId === memo.id)
    if (mine.length > 0) {
      out.push('', '### つながり', '')
      for (const l of mine) {
        const other = byId.get(l.fromId === memo.id ? l.toId : l.fromId)
        if (!other) continue
        const arrow = l.type === 'related' ? '―' : l.fromId === memo.id ? '→' : '←'
        const reason = l.reason ? `（理由：${l.reason}）` : ''
        out.push(`- ${LINK_TYPE_LABELS[l.type]} ${arrow} 「${firstLine(other.text)}」${reason}`)
      }
    }
  }
  return out.join('\n') + '\n'
}
