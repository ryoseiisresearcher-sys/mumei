# mumei（仮）

全国情報教育コンテスト 2026 応募作品のプロトタイプ。
メモから問いを広げ（具体化）、まとめ（抽象化）、作品のタネを組み立てる（構造化）。過去のメモは、似ているものが自動で候補として戻ってくる。

- 仕様：[docs/spec.md](docs/spec.md)
- 開発ログ：[docs/devlog.md](docs/devlog.md)

メモはすべて端末のブラウザの中（IndexedDB）に保存され、外部には送られない。

## 開発

Node 26（`.nvmrc`）と npm を使う。

```sh
npm install
npm run dev        # 開発サーバー
npm test           # 単体テスト
npm run typecheck  # 型チェック
npm run lint       # lint
npm run build      # 本番ビルド
```

## 公開（GitHub Pages）

`main` に push すると、`.github/workflows/deploy.yml` がチェックを通したうえで GitHub Pages に公開する。
初回だけ、リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にしておく。
