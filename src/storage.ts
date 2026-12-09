/**
 * ブラウザにデータを消されにくくするよう、永続的な保存を要求する（docs/spec.md §8）。
 * 断られても、対応していなくても、アプリはそのまま動く。
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
