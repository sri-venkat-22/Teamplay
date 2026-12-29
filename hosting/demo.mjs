// A self-contained practice build for a reviewer who cannot run a game server.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'vite'

const { output } = await build({
  resolve: {
    alias: {
      'node:crypto': resolve('hosting/random.ts'),
      './connection': resolve('hosting/practice.ts'),
    },
  },
  build: {
    write: false,
    cssCodeSplit: false,
    rolldownOptions: { input: resolve('src/main.tsx'), output: { format: 'iife' } },
  },
})
const code = output.find((file) => file.type === 'chunk' && file.isEntry).code
const style = output.find((file) => file.fileName.endsWith('.css')).source
const notices = [
  ...readdirSync('licenses').map((file) => 'licenses/' + file),
  'node_modules/react/LICENSE',
  'node_modules/react-dom/LICENSE',
  'node_modules/scheduler/LICENSE',
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')
const page = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#fcfbf8">
<title>Teamplays · Offline demo</title>
<link rel="icon" href="/mark.svg">
<style>${style}</style>
</head><body><div id="root"></div>
<script>${code.replace(/<\/script/gi, '<\\/script')}</script>
<script type="text/plain" id="credits">${notices}</script>
</body></html>`
const html = page.replace(/\/(?:assets\/[a-z-]+\.(?:woff2|webp)|(?:mark|dumpling)\.svg)/g, (path) => {
  const mime = path.endsWith('.woff2')
    ? 'font/woff2'
    : path.endsWith('.svg')
      ? 'image/svg+xml'
      : 'image/webp'
  return 'data:' + mime + ';base64,' + readFileSync('public' + path, 'base64')
})
mkdirSync('demo', { recursive: true })
writeFileSync('demo/Teamplays.html', html)
console.log('Open demo/Teamplays.html in a browser to play offline.')
