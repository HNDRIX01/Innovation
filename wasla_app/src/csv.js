// Semicolons and a byte order mark, so that a French Excel opens the file
// directly. A cell starting like a formula is kept as text.
const cell = (value) => {
  const text = String(value ?? '')
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`
}
export const toCsv = (rows) => `\ufeff${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`

export function download(name, rows) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
