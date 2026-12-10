// Gera a prévia em arquivo único (abre direto no navegador, sem servidor).
// Uso: PREVIEW=1 npx vite build && node scripts/gerar-preview.mjs <saida.html>
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join, extname, relative } from 'node:path'

const dist = 'dist-preview'
const out = process.argv[2] ?? 'mordidela-preview.html'
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.avif': 'image/avif' }
const dataUri = (file) => `data:${mime[extname(file).toLowerCase()]};base64,${readFileSync(file).toString('base64')}`

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
const images = walk('public').filter((f) => mime[extname(f).toLowerCase()])

let html = readFileSync(join(dist, 'index.html'), 'utf8')
// CSS e JS inline
html = html.replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g, (_, href) => `<style>${readFileSync(join(dist, href), 'utf8')}</style>`)
let js = ''
html = html.replace(/<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/g, (_, src) => {
  js = readFileSync(join(dist, src), 'utf8')
  return '<!--APP-->'
})
html = html.replace(/<link rel="modulepreload"[^>]*>/g, '')

// Fotos dos produtos: mapa caminho -> data URI (o banco guarda "/images/produtos/x.webp").
// Demais imagens (logo, fundo, hambúrguer da abertura): substitui o caminho literal.
const assets = {}
for (const f of images) {
  const p = '/' + relative('public', f).split('\\').join('/')
  if (p.startsWith('/images/produtos/')) assets[p] = dataUri(f)
  else {
    const uri = dataUri(f)
    js = js.split(`"${p}"`).join(`"${uri}"`).split(`'${p}'`).join(`'${uri}'`).split(`\`${p}\``).join(`\`${uri}\``)
    html = html.split(`"${p}"`).join(`"${uri}"`)
  }
}
const safe = (s) => s.replace(/<\/script/gi, '<\\/script')
// função de substituição: o JS minificado tem "$&", "$'" etc., que String.replace interpretaria
html = html.replace('<!--APP-->', () => `<script>window.__MORDIDELA_ASSETS__=${JSON.stringify(assets)}</script>\n<script type="module">${safe(js)}</script>`)
writeFileSync(out, html)
const left = [...new Set((html.match(/["'`]\/images\/[^"'`]+/g) ?? []).filter((s) => !s.includes('/produtos/')))]
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB${left.length ? ' | caminhos não embutidos: ' + left.join(', ') : ''}`)
