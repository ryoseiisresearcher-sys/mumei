import Dexie, { type EntityTable } from 'dexie'
import type { Link, Memo } from './types'

// 端末内の IndexedDB に保存する。サーバーには何も送らない。
export const db = new Dexie('mumei') as Dexie & {
  memos: EntityTable<Memo, 'id'>
  links: EntityTable<Link, 'id'>
}

// 文字列は「主キー, 索引, 索引, ...」。表の形を変えるときは version を上げる。
db.version(1).stores({
  memos: 'id, createdAt, kind, source',
  links: 'id, fromId, toId, type, status',
})
