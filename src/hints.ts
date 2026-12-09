export interface Hint {
  /** ボタンに出す文字（例：なぜ〜？） */
  label: string
  /** 入力欄に入れる文字（例：なぜ？） */
  insert: string
  /** 入れたあとのカーソルの位置（insert の先頭からの文字数） */
  caret: number
}

/** 「なぜ〜？」などの書き出しを入力欄の新しい行に入れ、〜の位置にカーソルを置く */
export function insertHint(text: string, hint: Hint): { text: string; caret: number } {
  const prefix = text === '' || text.endsWith('\n') ? text : text + '\n'
  return { text: prefix + hint.insert, caret: prefix.length + hint.caret }
}
