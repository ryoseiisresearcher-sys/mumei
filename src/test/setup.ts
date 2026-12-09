// テストでは本物の IndexedDB の代わりに fake-indexeddb を使う（dexie より先に読み込む必要がある）
import 'fake-indexeddb/auto'

// 画面のテスト（jsdom）では、初回の説明を出さない（説明そのもののテストでは消してから始める）
if (typeof window !== 'undefined') {
  window.localStorage.setItem('mumei:onboarded', '1')
}
