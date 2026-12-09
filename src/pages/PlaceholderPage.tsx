/** まだ作っていない画面 */
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="muted">この画面は準備中です。</p>
    </>
  )
}
