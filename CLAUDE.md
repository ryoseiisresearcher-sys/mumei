# CLAUDE.md

全情コン 2026 応募作品のプロトタイプ。**仕様は [docs/spec.md](docs/spec.md) がすべて**。作業前に必ず読むこと。

## 進め方
- `docs/spec.md` §11 の段階計画の順に、1段階ずつ作る。段階ごとにテスト・型チェック・lint を通し、人間の確認を待ってから次へ進む
- わからない点・決まっていない点は、実装前に質問する。勝手に決めない
- コミットメッセージは `段階N: <名前>`。**push は人間が行う**
- ライブラリやツールは、使う前に最新の公式ドキュメントでバージョンと使い方を確かめる
- 試したこと・うまくいかなかったこと・変えた判断は `docs/devlog.md` に日付つきで追記する（失敗も残す）
- ライブラリを足したら `docs/licenses.md` に追記する

## 今回のバージョンの大前提
- AI は組み込まない。メモを外部に送る処理を書かない
- データは端末内（IndexedDB）だけに保存する
- アプリ名は未定。表示名は `src/config.ts` の `APP_NAME` だけを使う

## コマンド
- `npm run dev` … 開発サーバー
- `npm test` … 単体テスト（Vitest）
- `npm run typecheck` … 型チェック
- `npm run lint` … lint（Oxlint）
- `npm run build` … 本番ビルド（`dist/`）

## 環境
- 開発者は Windows と Mac の2人。OS ごとのコマンドに頼るスクリプトを書かない
- Node は `.nvmrc` のバージョン（26 LTS）。パッケージ管理は npm
- 公開は GitHub Pages（`.github/workflows/deploy.yml`）。`base` はワークフローが `BASE_PATH` で渡す
