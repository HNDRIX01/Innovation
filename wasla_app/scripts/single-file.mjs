// Folds dist/ into one HTML file that opens with a double click: no server,
// no network, no installation on the presentation laptop.
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
let html = await readFile(join(dist, 'index.html'), 'utf8')

const cssPath = html.match(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/)
const jsPath = html.match(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/)
let css = await readFile(join(dist, cssPath[1]), 'utf8')

// Every supported browser reads woff2, so the older woff copies are dropped.
css = css.replace(/,\s*url\([^)]+\.woff\)\s*format\(["']woff["']\)/g, '')
for (const [match, file] of [...css.matchAll(/url\(\.\/([^)]+\.woff2)\)/g)]) {
  const font = await readFile(join(dist, dirname(cssPath[1]), file))
  css = css.replace(match, `url(data:font/woff2;base64,${font.toString('base64')})`)
}
const js = (await readFile(join(dist, jsPath[1]), 'utf8')).replaceAll('</script', '<\\/script')

html = html
  .replace(cssPath[0], () => `<style>${css}</style>`)
  .replace(jsPath[0], '')
  .replace('</body>', () => `<script type="module">${js}</script></body>`)
if (/(?:src|href)="\.\//.test(html)) throw new Error('A file is still linked from the single page.')

const out = join(root, 'Wasla_Demo.html')
await writeFile(out, html)
console.log(`Wasla_Demo.html  ${(html.length / 1024).toFixed(0)} kB`)
