import type { SeedInput } from '../db/operations'

const FIELDS: { key: keyof SeedInput; label: string; placeholder: string; required?: boolean }[] = [
  {
    key: 'idea',
    label: '作品案（必須）',
    placeholder: '例：朝ごはんの残りを見える化するアプリ',
    required: true,
  },
  { key: 'problem', label: '解決したい課題', placeholder: '例：寮の朝ごはんが毎日たくさん残る' },
  { key: 'tech', label: '使えそうな技術', placeholder: '例：スマホのカメラ、グラフ表示' },
  { key: 'firstStep', label: '最初の一歩', placeholder: '例：1週間、残りの量を写真で記録する' },
]

/** 作品のタネの4つの欄（構造化の画面と、タネの編集で使う） */
export function SeedFields({
  value,
  onChange,
  idPrefix,
}: {
  value: SeedInput
  onChange: (value: SeedInput) => void
  idPrefix: string
}) {
  return (
    <div className="seed-fields">
      {FIELDS.map((field) => {
        const id = `${idPrefix}-${field.key}`
        return (
          <div key={field.key} className="field">
            <label htmlFor={id}>{field.label}</label>
            <textarea
              id={id}
              rows={2}
              value={value[field.key]}
              placeholder={field.placeholder}
              required={field.required}
              onChange={(e) => onChange({ ...value, [field.key]: e.target.value })}
            />
          </div>
        )
      })}
    </div>
  )
}
