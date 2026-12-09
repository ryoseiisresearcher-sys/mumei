import { useEffect, useRef, useState, type ReactNode } from 'react'
import { insertSample } from '../db/dataOps'
import { closeOnboarding } from '../onboarding'

// 小さな図。点がメモ、線がつながり（マップと同じ色・線の形）
const C = { related: '#1d4ed8', concretize: '#0b6b52', abstract: '#5b34b0', structure: '#8a4b00', memo: '#6b7280' }

function Figure({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg className="onboarding-figure" viewBox="0 0 160 90" role="img" aria-label={label}>
      {children}
    </svg>
  )
}

const CARDS: { title: string; body: string; figure: ReactNode }[] = [
  {
    title: '書いたメモが、自然に戻ってくる',
    body: 'メモを保存すると、似ている過去のメモを見つけて「似ているメモ」として出します。つなぐかどうかは、あなたが決めます。',
    figure: (
      <Figure label="新しいメモと、似ている過去のメモが線でつながる図">
        <line x1="45" y1="45" x2="115" y2="45" stroke={C.related} strokeWidth="3" />
        <circle cx="45" cy="45" r="14" fill={C.memo} />
        <circle cx="115" cy="45" r="14" fill={C.memo} opacity="0.6" />
      </Figure>
    ),
  },
  {
    title: '問いを広げる（具体化）',
    body: '1つのメモから、より細かい問いをいくつも書き出します。「なぜ〜？」「どうすれば〜？」のヒントも使えます。',
    figure: (
      <Figure label="1つのメモから3つの問いへ破線の矢印が伸びる図">
        {[30, 80, 130].map((x) => (
          <line key={x} x1="80" y1="22" x2={x} y2="70" stroke={C.concretize} strokeWidth="3" strokeDasharray="7 5" />
        ))}
        <circle cx="80" cy="20" r="13" fill={C.memo} />
        {[30, 80, 130].map((x) => (
          <rect key={x} x={x - 11} y="62" width="22" height="18" rx="4" fill={C.concretize} />
        ))}
      </Figure>
    ),
  },
  {
    title: 'まとめる（抽象化）',
    body: 'いくつかのメモに共通する、より大きな問いを見つけます。ホームの「選ぶ」から使えます。',
    figure: (
      <Figure label="3つのメモから1つの上位の問いへ点線の矢印が集まる図">
        {[30, 80, 130].map((x) => (
          <line key={x} x1={x} y1="70" x2="80" y2="24" stroke={C.abstract} strokeWidth="3" strokeDasharray="2 5" />
        ))}
        <polygon points="80,6 96,22 80,38 64,22" fill={C.abstract} />
        {[30, 80, 130].map((x) => (
          <circle key={x} cx={x} cy="72" r="11" fill={C.memo} />
        ))}
      </Figure>
    ),
  },
  {
    title: '作品のタネにする（構造化）',
    body: 'つながったメモから、作品案・解決したい課題・使えそうな技術・最初の一歩を組み立てます。',
    figure: (
      <Figure label="いくつかのメモから二重線で作品のタネに集まる図">
        {[
          [25, 25],
          [25, 70],
          [60, 80],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <line x1={x} y1={y} x2="120" y2="45" stroke={C.structure} strokeWidth="6" />
            <line x1={x} y1={y} x2="120" y2="45" stroke="#ffffff" strokeWidth="2" />
          </g>
        ))}
        {[
          [25, 25],
          [25, 70],
          [60, 80],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="10" fill={C.memo} />
        ))}
        <polygon
          points="120,22 126,38 143,39 130,50 134,67 120,58 106,67 110,50 97,39 114,38"
          fill={C.structure}
        />
      </Figure>
    ),
  },
  {
    title: 'メモは、この端末の中だけに',
    body: 'メモは外部に送られず、このブラウザの中だけに保存されます。ブラウザのデータを消すとメモも消えるので、設定からときどき書き出しておくと安心です。',
    figure: (
      <Figure label="スマホの中にメモが入っている図">
        <rect x="58" y="6" width="44" height="78" rx="8" fill="none" stroke={C.memo} strokeWidth="3" />
        <circle cx="72" cy="35" r="7" fill={C.memo} />
        <circle cx="90" cy="50" r="7" fill={C.memo} />
        <line x1="72" y1="35" x2="90" y2="50" stroke={C.related} strokeWidth="2" />
      </Figure>
    ),
  },
]

/** 初回の説明（docs/spec.md F10）。スキップでき、設定から見直せる */
export function Onboarding() {
  const [index, setIndex] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const card = CARDS[index]
  const last = index === CARDS.length - 1

  // カードが変わったら見出しに移る（読み上げで内容が伝わるように）
  useEffect(() => {
    headingRef.current?.focus()
  }, [index])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeOnboarding()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="onboarding-backdrop">
      <div className="onboarding" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
        <p className="onboarding-step">
          {index + 1} / {CARDS.length}
        </p>
        {card.figure}
        <h2 id="onboarding-title" ref={headingRef} tabIndex={-1}>
          {card.title}
        </h2>
        <p>{card.body}</p>

        <div className="onboarding-dots" aria-hidden="true">
          {CARDS.map((_, i) => (
            <span key={i} className={i === index ? 'is-current' : undefined} />
          ))}
        </div>

        {last ? (
          <div className="onboarding-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                void insertSample().finally(closeOnboarding)
              }}
            >
              サンプルで試してみる
            </button>
            <button type="button" className="btn" onClick={closeOnboarding}>
              自分のメモから始める
            </button>
            <button type="button" className="btn btn-small" onClick={() => setIndex(index - 1)}>
              もどる
            </button>
          </div>
        ) : (
          <div className="onboarding-actions">
            <button type="button" className="btn btn-primary" onClick={() => setIndex(index + 1)}>
              次へ
            </button>
            {index > 0 && (
              <button type="button" className="btn" onClick={() => setIndex(index - 1)}>
                もどる
              </button>
            )}
            <button type="button" className="btn btn-small onboarding-skip" onClick={closeOnboarding}>
              スキップ
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
