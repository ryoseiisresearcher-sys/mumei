import { useSyncExternalStore } from 'react'

// 初回の説明（docs/spec.md F10）を出すかどうか。一度閉じたら、この端末では出さない（設定から見直せる）。

export const ONBOARDED_KEY = 'mumei:onboarded'

let open: boolean | null = null
const listeners = new Set<() => void>()

function readInitial(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDED_KEY) !== '1'
  } catch {
    return false
  }
}

function emit() {
  for (const l of listeners) l()
}

export function isOnboardingOpen(): boolean {
  if (open === null) open = readInitial()
  return open
}

export function openOnboarding(): void {
  open = true
  emit()
}

export function closeOnboarding(): void {
  open = false
  try {
    window.localStorage.setItem(ONBOARDED_KEY, '1')
  } catch {
    // 保存できなくても、今回は閉じる
  }
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useOnboardingOpen(): boolean {
  return useSyncExternalStore(subscribe, isOnboardingOpen)
}

/** テスト用：localStorage を読み直させる */
export function resetOnboardingForTest(): void {
  open = null
}
