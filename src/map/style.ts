// マップの見た目。線の種類は、色と線の形（実線・破線・点線・二重線）の両方で区別する。
// 点の種類は、色と形の両方で区別する。
// Cytoscape の line-style は solid / dotted / dashed だけなので、二重線は
// 「線の中を背景色にして、縁取り（line-outline）を線の色にする」ことで描く。

import type { StylesheetJson } from 'cytoscape'
import type { LinkType, MemoKind } from '../db/types'

interface Palette {
  /** マップの背景（CSS の --surface と同じ色） */
  surface: string
  text: string
  textOutline: string
  link: Record<LinkType, string>
  kind: Record<MemoKind, string>
}

const LIGHT: Palette = {
  surface: '#f4f5f7',
  text: '#1a1a1a',
  textOutline: '#ffffff',
  link: { related: '#1d4ed8', concretize: '#0b6b52', abstract: '#5b34b0', structure: '#8a4b00' },
  kind: { memo: '#6b7280', question: '#0b6b52', abstract: '#5b34b0', seed: '#8a4b00' },
}

const DARK: Palette = {
  surface: '#222326',
  text: '#f2f2f2',
  textOutline: '#161616',
  link: { related: '#93b4ff', concretize: '#6fe0c0', abstract: '#c6b0ff', structure: '#ffc46b' },
  kind: { memo: '#c4c8cf', question: '#6fe0c0', abstract: '#c6b0ff', seed: '#ffc46b' },
}

export function palette(dark: boolean): Palette {
  return dark ? DARK : LIGHT
}

export const LINE_STYLE: Record<LinkType, 'solid' | 'dashed' | 'dotted' | 'double'> = {
  related: 'solid',
  concretize: 'dashed',
  abstract: 'dotted',
  structure: 'double',
}

/** 凡例の SVG で使う破線のパターン（Cytoscape の線の形に合わせる） */
export const DASH_ARRAY: Record<LinkType, string | undefined> = {
  related: undefined,
  concretize: '8 5',
  abstract: '2 4',
  structure: undefined,
}

export const NODE_SHAPE: Record<MemoKind, 'ellipse' | 'round-rectangle' | 'diamond' | 'star'> = {
  memo: 'ellipse',
  question: 'round-rectangle',
  abstract: 'diamond',
  seed: 'star',
}

export function buildStyle(dark: boolean): StylesheetJson {
  const p = palette(dark)
  const kinds = Object.keys(NODE_SHAPE) as MemoKind[]
  const types = Object.keys(LINE_STYLE) as LinkType[]
  return [
    {
      selector: 'node',
      style: {
        label: 'data(label)',
        'font-size': 15,
        'text-wrap': 'ellipsis',
        'text-max-width': '140px',
        'font-family':
          // Cytoscape は引用符 ' を受け付けないので、名前は引用符なしで書く
        'system-ui, -apple-system, Hiragino Sans, Noto Sans JP, Yu Gothic UI, Meiryo, sans-serif',
        color: p.text,
        'text-valign': 'bottom',
        'text-margin-y': 4,
        'text-outline-color': p.textOutline,
        'text-outline-width': 2,
        width: 26,
        height: 26,
      },
    },
    ...kinds.map((kind) => ({
      selector: `node[kind = "${kind}"]`,
      style: {
        'background-color': p.kind[kind],
        shape: NODE_SHAPE[kind],
        ...(kind === 'seed' ? { width: 36, height: 36 } : {}),
      },
    })),
    {
      selector: 'edge',
      style: {
        width: 3,
        'curve-style': 'bezier',
        'target-arrow-shape': 'triangle',
        'arrow-scale': 0.9,
      },
    },
    ...types.map((type) => ({
      selector: `edge[type = "${type}"]`,
      style: {
        'line-color': p.link[type],
        'target-arrow-color': p.link[type],
        ...(LINE_STYLE[type] === 'double'
          ? { 'line-style': 'solid', 'line-color': p.surface, width: 3, 'line-outline-width': 2, 'line-outline-color': p.link[type] }
          : { 'line-style': LINE_STYLE[type] }),
        // 関連は向きがないので矢印を出さない
        ...(type === 'related' ? { 'target-arrow-shape': 'none' } : {}),
      },
    })),
    {
      selector: 'edge:selected',
      style: { 'overlay-opacity': 0.2 },
    },
  ] as StylesheetJson
}
