import { build } from 'vite'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { extname, resolve } from 'node:path'
import { tmpdir } from 'node:os'

const manifest = '.openai/hosting.json'
if (!existsSync(manifest)) {
  await build()
} else {
  // Produce a self-contained Worker. Only the Vite output is served to visitors.
  const ui = mkdtempSync(resolve(tmpdir(), 'teamplay-client-'))
  const files = {}
  const types = {
    '.js': 'text/javascript',
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.webp': 'image/webp',
    '.png': 'image/png',
  }
  try {
    await build({
      define: { 'import.meta.env.VITE_HOSTED': 'true' },
      build: { outDir: ui, emptyOutDir: true },
    })
    for (const name of readdirSync(ui, { recursive: true, withFileTypes: true })) {
      if (!name.isFile()) continue
      const file = resolve(name.parentPath, name.name)
      const type = types[extname(file)]
      if (!type) throw new Error('Unrecognized asset ' + file)
      files[file.slice(ui.length).replaceAll('\\', '/')] = [type, readFileSync(file, 'base64')]
    }
  } finally {
    rmSync(ui, { recursive: true, force: true })
  }
  await build({
    publicDir: false,
    resolve: { alias: { 'node:crypto': resolve('hosting/random.ts') } },
    build: {
      target: 'es2022',
      outDir: 'dist',
      emptyOutDir: true,
      lib: { entry: 'hosting/worker.ts', formats: ['es'], fileName: () => 'server/index.js' },
    },
  })
  const worker = 'dist/server/index.js'
  writeFileSync(worker, 'const files = ' + JSON.stringify(files) + ';\n' + readFileSync(worker, 'utf8'))
  mkdirSync('dist/.openai', { recursive: true })
  copyFileSync(manifest, 'dist/' + manifest)
}
