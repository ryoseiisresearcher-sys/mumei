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
  },
})
