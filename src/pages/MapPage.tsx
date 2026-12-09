import cytoscape, { type Core } from 'cytoscape'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { LinkType, MemoKind } from '../db/types'
import { useCorpus } from '../hooks/useCorpus'
import { KIND_LABELS, LINK_TYPE_LABELS } from '../labels'
import { buildGraph, type GraphEdge } from '../map/graph'
import { buildStyle, DASH_ARRAY, palette } from '../map/style'
import { hrefFor, navigate } from '../router'

function prefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** 最初に描くときの縮小の下限。これより小さいと、スマホでメモの文字が読めない */
const MIN_FIRST_ZOOM = 0.8

const LINK_TYPES: LinkType[] = ['related', 'concretize', 'abstract', 'structure']
const KINDS: MemoKind[] = ['memo', 'question', 'abstract', 'seed']

function KindShape({ kind, color }: { kind: MemoKind; color: string }) {
  switch (kind) {
    case 'memo':
      return <circle cx="9" cy="9" r="7" fill={color} />
    case 'question':
      return <rect x="2" y="3" width="14" height="12" rx="3" fill={color} />
    case 'abstract':
      return <polygon points="9,1 17,9 9,17 1,9" fill={color} />
    case 'seed':
      return <polygon points="9,1 11.4,6.5 17,7 12.7,10.8 14,16.5 9,13.5 4,16.5 5.3,10.8 1,7 6.6,6.5" fill={color} />
  }
}

/** 凡例：線の種類（色と線の形）と、点の種類（色と形） */
function Legend({ dark }: { dark: boolean }) {
  const p = palette(dark)
  return (
    <div className="map-legend" aria-label="凡例">
      <ul>
        {LINK_TYPES.map((type) => (
          <li key={type}>
            <svg width="40" height="12" aria-hidden="true">
              {type === 'structure' ? (
                <>
                  <line x1="2" y1="3" x2="38" y2="3" stroke={p.link[type]} strokeWidth="2" />
                  <line x1="2" y1="9" x2="38" y2="9" stroke={p.link[type]} strokeWidth="2" />
                </>
              ) : (
                <line
                  x1="2"
                  y1="6"
                  x2="38"
                  y2="6"
                  stroke={p.link[type]}
                  strokeWidth="3"
                  strokeDasharray={DASH_ARRAY[type]}
                />
              )}
            </svg>
            {LINK_TYPE_LABELS[type]}
          </li>
        ))}
      </ul>
      <ul>
        {KINDS.map((kind) => (
          <li key={kind}>
            <svg width="18" height="18" aria-hidden="true">
              <KindShape kind={kind} color={p.kind[kind]} />
            </svg>
            {KIND_LABELS[kind]}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 線を押したときに出す、つながりの中身 */
function EdgeInfo({
  edge,
  textOf,
  onClose,
}: {
  edge: GraphEdge
  textOf: (id: string) => string
  onClose: () => void
}) {
  const arrow = edge.type === 'related' ? '―' : '→'
  return (
    <div className={`edge-info link-item link-${edge.type}`} role="status">
      <span className="link-role">{LINK_TYPE_LABELS[edge.type]}のつながり</span>
      <p>
        <a href={hrefFor({ name: 'memo', id: edge.source })}>{textOf(edge.source)}</a> {arrow}{' '}
        <a href={hrefFor({ name: 'memo', id: edge.target })}>{textOf(edge.target)}</a>
      </p>
      <p className="link-reason">{edge.reason ? `理由：${edge.reason}` : '理由はまだ書かれていません。'}</p>
      <div className="button-row">
        <button type="button" className="btn btn-small" onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  )
}

/** つながりマップ（docs/spec.md F8）。点を押すとメモが開き、線を押すとつながりの理由が出る */
export default function MapPage() {
  const corpus = useCorpus()
  const [includeIsolated, setIncludeIsolated] = useState(false)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)
  const dark = prefersDark()

  const graph = useMemo(
    () => (corpus ? buildGraph(corpus.memos, corpus.links, { includeIsolated }) : null),
    [corpus, includeIsolated],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!graph || !container || graph.nodes.length === 0) return
    const cy = cytoscape({
      container,
      elements: [
        ...graph.nodes.map((n) => ({ data: { id: n.id, label: n.label, kind: n.kind } })),
        ...graph.edges.map((e) => ({ data: { id: e.id, source: e.source, target: e.target, type: e.type } })),
      ],
      style: buildStyle(dark),
      minZoom: 0.3,
      maxZoom: 3,
    })
    // 小さい画面でも文字が読めるよう、点どうしを近めに置く
    const layout = cy.layout({
      name: 'cose',
      animate: false,
      padding: 16,
      nodeDimensionsIncludeLabels: true,
      idealEdgeLength: () => 60,
      nodeRepulsion: () => 6000,
      componentSpacing: 30,
    })
    // 全体を収めると文字が読めないほど小さくなるときは、縮小を止めて中央を見せる（指で動かせる）
    layout.one('layoutstop', () => {
      if (cy.zoom() < MIN_FIRST_ZOOM) {
        cy.zoom(MIN_FIRST_ZOOM)
        cy.center()
      }
    })
    layout.run()
    cy.on('tap', 'node', (e) => navigate({ name: 'memo', id: e.target.id() }))
    cy.on('tap', 'edge', (e) => setSelectedEdgeId(e.target.id()))
    cy.on('tap', (e) => {
      if (e.target === cy) setSelectedEdgeId(null)
    })
    cyRef.current = cy
    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [graph, dark])

  if (!corpus || !graph) return <p className="muted">読み込み中…</p>

  const textOf = (id: string) => corpus.memosById.get(id)?.text ?? '（消されたメモ）'
  const selectedEdge = graph.edges.find((e) => e.id === selectedEdgeId)

  return (
    <>
      <h1>つながりマップ</h1>
      <p className="page-intro">点はメモ、線はつながり。点を押すとメモが開き、線を押すとつながりの理由が出ます。指でドラッグすると動かせて、2本指で拡大・縮小できます。</p>

      <div className="map-toolbar">
        <label className="check-label">
          <input
            type="checkbox"
            checked={includeIsolated}
            onChange={(e) => setIncludeIsolated(e.target.checked)}
          />
          つながっていないメモも表示する
        </label>
        {graph.nodes.length > 0 && (
          <button type="button" className="btn btn-small" onClick={() => cyRef.current?.fit(undefined, 24)}>
            全体を表示
          </button>
        )}
      </div>
      {graph.hiddenCount > 0 && (
        <p className="hint">つながりのないメモ {graph.hiddenCount}件は表示していません。</p>
      )}

      {graph.nodes.length === 0 ? (
        <div className="empty">
          {corpus.memos.length === 0 ? (
            <p>まだメモがありません。</p>
          ) : (
            <p>
              まだつながりがありません。メモの詳細で「つなぐ」を押したり、問いを広げたりすると、ここに線が出ます。
            </p>
          )}
        </div>
      ) : (
        <div
          ref={containerRef}
          className="map-canvas"
          role="img"
          aria-label={`つながりマップ：メモ${graph.nodes.length}件、つながり${graph.edges.length}本。下の「つながりを文字で見る」でも同じ内容を読めます。`}
        />
      )}

      {selectedEdge && (
        <EdgeInfo edge={selectedEdge} textOf={textOf} onClose={() => setSelectedEdgeId(null)} />
      )}

      <Legend dark={dark} />

      {graph.edges.length > 0 && (
        <details className="map-text-list">
          <summary>つながりを文字で見る（{graph.edges.length}本）</summary>
          <ul>
            {graph.edges.map((e) => (
              <li key={e.id}>
                <span className="link-role">{LINK_TYPE_LABELS[e.type]}</span>{' '}
                <a href={hrefFor({ name: 'memo', id: e.source })}>{textOf(e.source)}</a>{' '}
                {e.type === 'related' ? '―' : '→'}{' '}
                <a href={hrefFor({ name: 'memo', id: e.target })}>{textOf(e.target)}</a>
                {e.reason && <span className="link-reason">（理由：{e.reason}）</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}
