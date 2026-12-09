import type { RefObject } from 'react'
import { insertHint, type Hint } from '../hints'

/** 書き方のヒントのボタン。押すと入力欄に書き出しが入る */
export function HintButtons({
  hints,
  text,
  setText,
  textareaRef,
}: {
  hints: readonly Hint[]
  text: string
  setText: (text: string) => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
}) {
  return (
    <div className="hints" role="group" aria-label="書き方のヒント">
      <span className="hint">ヒント：</span>
      {hints.map((hint) => (
        <button
          key={hint.label}
          type="button"
          className="chip"
          onClick={() => {
            const next = insertHint(text, hint)
            setText(next.text)
            requestAnimationFrame(() => {
              textareaRef.current?.focus()
              textareaRef.current?.setSelectionRange(next.caret, next.caret)
            })
          }}
        >
          {hint.label}
        </button>
      ))}
    </div>
  )
}
