const dateTimeFormat = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** ISO 日時を「2026/12/10 09:05」の形にする */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso))
}
