import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type ChangeEvent } from 'react'
import { APP_NAME, FILE_PREFIX } from '../config'
import { BackupFormatError, parseBackup, toBackup, toMarkdown, type Backup } from '../data/backup'
import { fileToMemoText, splitPastedText, type SplitMode } from '../data/importText'
import {
  countSampleMemos,
  deleteAll,
  importTexts,
  insertSample,
  readAll,
  removeSample,
  restoreBackup,
} from '../db/dataOps'
import { db } from '../db/db'
import { downloadText, timestampForFile } from '../download'
import { formatDateTime } from '../format'
import { openOnboarding } from '../onboarding'

const PREVIEW_COUNT = 3

function Preview({ items }: { items: string[] }) {
  return (
    <div className="import-preview">
      <p>
        <strong>{items.length}件</strong>のメモとして取り込みます。
      </p>
      <ol>
        {items.slice(0, PREVIEW_COUNT).map((item, i) => (
          <li key={i}>{item.length > 60 ? item.slice(0, 60) + '…' : item}</li>
        ))}
      </ol>
      {items.length > PREVIEW_COUNT && <p className="hint">ほか {items.length - PREVIEW_COUNT}件</p>}
    </div>
  )
}

function Status({ text, error = false }: { text: string; error?: boolean }) {
  return (
    <p className={`status${error ? ' error' : ''}`} role={error ? 'alert' : 'status'}>
      {text}
    </p>
  )
}

function PasteImport() {
  const [text, setText] = useState('')
  const [mode, setMode] = useState<SplitMode>('line')
  const [status, setStatus] = useState('')
  const items = splitPastedText(text, mode)

  async function run() {
    try {
      const memos = await importTexts(items)
      setText('')
      setStatus(`${memos.length}件取り込みました。ホームで見られます。`)
    } catch {
      setStatus('取り込めませんでした。もう一度試してください。')
    }
  }

  return (
    <section className="settings-section" aria-labelledby="paste-heading">
      <h2 id="paste-heading">テキストを貼り付けて取り込む</h2>
      <p className="hint">スマホのメモアプリなどに書いた文章を、まとめて貼り付けられます。</p>
      <label htmlFor="paste-input" className="field-label">
        取り込むテキスト
      </label>
      <textarea
        id="paste-input"
        rows={5}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setStatus('')
        }}
      />
      <fieldset className="radio-group">
        <legend>分け方</legend>
        <label>
          <input type="radio" name="split-mode" checked={mode === 'line'} onChange={() => setMode('line')} />
          1行＝1メモ
        </label>
        <label>
          <input
            type="radio"
            name="split-mode"
            checked={mode === 'blank'}
            onChange={() => setMode('blank')}
          />
          空行で区切る
        </label>
      </fieldset>
      {items.length > 0 && <Preview items={items} />}
      <div className="button-row">
        <button type="button" className="btn btn-primary" disabled={items.length === 0} onClick={() => void run()}>
          {items.length > 0 ? `${items.length}件を取り込む` : '取り込む'}
        </button>
      </div>
      <Status text={status} />
    </section>
  )
}

function FileImport() {
  const [pending, setPending] = useState<string[] | null>(null)
  const [status, setStatus] = useState('')

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    if (files.length === 0) return
    try {
      const texts = (await Promise.all(files.map((f) => f.text())))
        .map(fileToMemoText)
        .filter((t): t is string => t !== null)
      setPending(texts)
      setStatus(texts.length === 0 ? '中身のあるファイルがありませんでした。' : '')
    } catch {
      setStatus('ファイルを読めませんでした。')
    }
  }

  async function run() {
    if (!pending) return
    try {
      const memos = await importTexts(pending)
      setPending(null)
      setStatus(`${memos.length}件取り込みました。ホームで見られます。`)
    } catch {
      setStatus('取り込めませんでした。もう一度試してください。')
    }
  }

  return (
    <section className="settings-section" aria-labelledby="file-import-heading">
      <h2 id="file-import-heading">ファイルから取り込む</h2>
      <p className="hint">
        Markdown（.md）やテキスト（.txt）のファイルを、1ファイル＝1メモで取り込みます。先頭の frontmatter は除きます。
      </p>
      <label htmlFor="file-import-input" className="field-label">
        ファイルを選ぶ（複数可）
      </label>
      <input
        id="file-import-input"
        type="file"
        multiple
        accept=".md,.txt,.markdown,text/markdown,text/plain"
        onChange={(e) => void onChange(e)}
      />
      {pending && pending.length > 0 && (
        <>
          <Preview items={pending} />
          <div className="button-row">
            <button type="button" className="btn btn-primary" onClick={() => void run()}>
              {pending.length}件を取り込む
            </button>
            <button type="button" className="btn" onClick={() => setPending(null)}>
              やめる
            </button>
          </div>
        </>
      )}
      <Status text={status} />
    </section>
  )
}

function SampleSection() {
  const sampleCount = useLiveQuery(countSampleMemos)
  const [status, setStatus] = useState('')

  async function add() {
    const added = await insertSample()
    setStatus(added ? 'サンプルを入れました。ホームで見られます。' : 'サンプルはもう入っています。')
  }

  async function remove() {
    if (!window.confirm('サンプルのメモだけを削除しますか？\n自分で書いたメモは残ります。')) return
    const n = await removeSample()
    setStatus(`サンプルのメモ${n}件を削除しました。`)
  }

  return (
    <section className="settings-section" aria-labelledby="sample-heading">
      <h2 id="sample-heading">サンプルデータ</h2>
      <p className="hint">
        使い方を試すための、架空のメモです。3つの操作とつながりが一通り入っています。
        {sampleCount ? `（いま${sampleCount}件入っています）` : ''}
      </p>
      <div className="button-row">
        <button type="button" className="btn" disabled={!!sampleCount} onClick={() => void add()}>
          サンプルを入れる
        </button>
        <button type="button" className="btn" disabled={!sampleCount} onClick={() => void remove()}>
          サンプルだけ消す
        </button>
      </div>
      <Status text={status} />
    </section>
  )
}

function ExportSection() {
  const [status, setStatus] = useState('')

  async function exportAs(kind: 'json' | 'md') {
    const { memos, links } = await readAll()
    const stamp = timestampForFile()
    if (kind === 'json') {
      downloadText(
        `${FILE_PREFIX}-backup-${stamp}.json`,
        JSON.stringify(toBackup(memos, links), null, 2),
        'application/json',
      )
    } else {
      downloadText(`${FILE_PREFIX}-${stamp}.md`, toMarkdown(APP_NAME, memos, links), 'text/markdown')
    }
    setStatus(`メモ${memos.length}件を書き出しました。`)
  }

  return (
    <section className="settings-section" aria-labelledby="export-heading">
      <h2 id="export-heading">書き出し</h2>
      <p className="hint">
        JSON はバックアップ用で、「復元」で元に戻せます。Markdown は人が読む用です（Obsidian などでも開けます）。
      </p>
      <div className="button-row">
        <button type="button" className="btn" onClick={() => void exportAs('json')}>
          JSON で書き出す（バックアップ）
        </button>
        <button type="button" className="btn" onClick={() => void exportAs('md')}>
          Markdown で書き出す
        </button>
      </div>
      <Status text={status} />
    </section>
  )
}

function RestoreSection({ memoCount }: { memoCount: number }) {
  const [pending, setPending] = useState<Backup | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setStatus('')
    setError('')
    try {
      setPending(parseBackup(await file.text()))
    } catch (err) {
      setPending(null)
      setError(err instanceof BackupFormatError ? `読み込めませんでした：${err.message}` : 'ファイルを読めませんでした。')
    }
  }

  async function run() {
    if (!pending) return
    if (!window.confirm(`今のデータ（メモ${memoCount}件）を、バックアップの内容で置き換えます。よろしいですか？`)) {
      return
    }
    try {
      await restoreBackup(pending)
      setStatus(`復元しました（メモ${pending.memos.length}件）。`)
      setPending(null)
    } catch {
      setError('復元できませんでした。もう一度試してください。')
    }
  }

  return (
    <section className="settings-section" aria-labelledby="restore-heading">
      <h2 id="restore-heading">バックアップから復元</h2>
      <p className="hint">JSON で書き出したファイルを選ぶと、今のデータを置き換えて元に戻します。</p>
      <label htmlFor="restore-input" className="field-label">
        バックアップのファイルを選ぶ
      </label>
      <input id="restore-input" type="file" accept=".json,application/json" onChange={(e) => void onChange(e)} />
      {pending && (
        <div className="import-preview">
          <p>
            バックアップ{pending.exportedAt ? `（${formatDateTime(pending.exportedAt)} に書き出し）` : ''}：メモ
            {pending.memos.length}件、つながり{pending.links.filter((l) => l.status === 'accepted').length}本
          </p>
          <p className="hint">今のデータ（メモ{memoCount}件）は置き換わります。</p>
          <div className="button-row">
            <button type="button" className="btn btn-danger" onClick={() => void run()}>
              置き換えて復元する
            </button>
            <button type="button" className="btn" onClick={() => setPending(null)}>
              やめる
            </button>
          </div>
        </div>
      )}
      <Status text={status} />
      {error && <Status text={error} error />}
    </section>
  )
}

function DeleteAllSection({ memoCount }: { memoCount: number }) {
  const [status, setStatus] = useState('')

  async function run() {
    if (
      !window.confirm(
        `すべてのメモ（${memoCount}件）とつながりを削除します。元に戻せません。\n先に「JSON で書き出す」でバックアップしておくと安心です。\n\n本当に削除しますか？`,
      )
    ) {
      return
    }
    await deleteAll()
    setStatus('すべてのデータを削除しました。')
  }

  return (
    <section className="settings-section" aria-labelledby="delete-all-heading">
      <h2 id="delete-all-heading">すべてのデータを削除</h2>
      <div className="button-row">
        <button type="button" className="btn btn-danger" disabled={memoCount === 0} onClick={() => void run()}>
          すべてのデータを削除する
        </button>
      </div>
      <Status text={status} />
    </section>
  )
}

function AboutData() {
  const [persisted, setPersisted] = useState<boolean | null>(null)
  useEffect(() => {
    navigator.storage
      ?.persisted?.()
      .then(setPersisted)
      .catch(() => setPersisted(null))
  }, [])

  return (
    <section className="settings-section" aria-labelledby="about-data-heading">
      <h2 id="about-data-heading">データの保存場所</h2>
      <p>
        メモはすべて、この端末のブラウザの中だけに保存されています。外部には送られません。
        ブラウザのデータを消すとメモも消えるので、ときどき書き出しておくと安心です。
      </p>
      {persisted !== null && (
        <p className="hint">
          ブラウザにデータを消されにくくする設定：
          {persisted ? '有効' : 'まだ許可されていません（ブラウザが判断します。ふだん使う分には問題ありません）'}
        </p>
      )}
    </section>
  )
}

function HowToUse() {
  return (
    <section className="settings-section" aria-labelledby="how-to-heading">
      <h2 id="how-to-heading">使い方</h2>
      <p className="hint">はじめに出た説明（3つの操作など）を、もう一度見られます。</p>
      <div className="button-row">
        <button type="button" className="btn" onClick={openOnboarding}>
          使い方をもう一度見る
        </button>
      </div>
    </section>
  )
}

export function SettingsPage() {
  const memoCount = useLiveQuery(() => db.memos.count()) ?? 0
  return (
    <>
      <h1>設定</h1>
      <HowToUse />
      <AboutData />
      <PasteImport />
      <FileImport />
      <SampleSection />
      <ExportSection />
      <RestoreSection memoCount={memoCount} />
      <DeleteAllSection memoCount={memoCount} />
    </>
  )
}
