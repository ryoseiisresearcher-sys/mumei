// サンプルデータ（docs/spec.md F2）。探究学習のテーマを探す中高生・高専生を想定した、架空のメモ。
// 実在の人や団体は出さない。3つの操作と関連づけが一通り見られるよう、線も少し入れておく。

import type { LinkType, MemoKind, SeedDetail } from '../db/types'

export interface SampleMemo {
  key: string
  text: string
  kind: MemoKind
  seed?: SeedDetail
}

export interface SampleLink {
  from: string
  to: string
  type: LinkType
  reason?: string
}

export const SAMPLE_MEMOS: SampleMemo[] = [
  { key: 'breakfast', text: '寮の朝ごはんは、毎日けっこう残されている', kind: 'memo' },
  { key: 'notebook', text: '授業のノートを、テスト前にしか見返さない', kind: 'memo' },
  { key: 'bus', text: '通学のバスで、毎朝同じ人が単語帳を開いている', kind: 'memo' },
  { key: 'library', text: '図書館の本の返却期限を、よく忘れてしまう', kind: 'memo' },
  { key: 'phonememo', text: 'スマホのメモアプリに書いたアイディアを、あとで読み返したことがない', kind: 'memo' },
  { key: 'skip', text: '朝ごはんを食べない人は、夜ふかしをしている人が多い気がする', kind: 'memo' },
  { key: 'vending', text: '学校の自販機、売り切れのランプがずっとついている', kind: 'memo' },
  { key: 'night', text: '夜スマホを見ていると、気づいたら1時になっている', kind: 'memo' },
  { key: 'festival', text: '文化祭の準備で、誰が何をしているのか分からなくなる', kind: 'memo' },
  { key: 'sleep', text: '睡眠時間が短い日は、授業に集中できない', kind: 'memo' },
  { key: 'garbage', text: '地域のごみの分別ルールが、引っ越すたびに違って困る', kind: 'memo' },
  { key: 'why-left', text: 'なぜ寮の朝ごはんは残されやすい？', kind: 'question' },
  { key: 'how-eat', text: 'どうすれば朝ごはんを残さず食べてもらえる？', kind: 'question' },
  { key: 'why-not-review', text: '人はなぜ、書いたものを見返さないのか？', kind: 'abstract' },
  {
    key: 'seed-breakfast',
    text: '朝ごはんの残りを見える化して、献立づくりに生かすしくみ',
    kind: 'seed',
    seed: {
      problem: '寮の朝ごはんが毎日残され、食品ロスになっている',
      tech: 'スマホのカメラで残りを撮影し、グラフで表示する',
      firstStep: '1週間、朝ごはんの残りを写真で記録してみる',
    },
  },
  { key: 'wish', text: '書いたメモが、あとから自然に目に入るしくみがあればいいのに', kind: 'memo' },
]

export const SAMPLE_LINKS: SampleLink[] = [
  { from: 'breakfast', to: 'why-left', type: 'concretize' },
  { from: 'breakfast', to: 'how-eat', type: 'concretize' },
  { from: 'notebook', to: 'why-not-review', type: 'abstract' },
  { from: 'phonememo', to: 'why-not-review', type: 'abstract' },
  { from: 'breakfast', to: 'seed-breakfast', type: 'structure' },
  { from: 'why-left', to: 'seed-breakfast', type: 'structure' },
  { from: 'how-eat', to: 'seed-breakfast', type: 'structure' },
  { from: 'skip', to: 'night', type: 'related', reason: 'どちらも夜ふかしと朝の話' },
  { from: 'night', to: 'sleep', type: 'related', reason: '睡眠不足が集中に影響しているかも' },
]
