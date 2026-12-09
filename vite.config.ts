import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages では https://<user>.github.io/<リポジトリ名>/ で公開されるため、
  // デプロイ用のワークフローが BASE_PATH=/<リポジトリ名>/ を渡す。手元では "/"。
  base: process.env.BASE_PATH ?? '/',
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    // ファイルを変えた直後の1回目だけ「Vitest failed to find the runner」で落ちることがあったため、
    // 変換結果のキャッシュを止めて様子を見ている（docs/devlog.md 2026-12-09）
    fsModuleCache: false,
  },
})
