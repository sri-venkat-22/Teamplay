import { build } from 'vite'
import { execFileSync } from 'node:child_process'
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
const aws = process.argv.includes('--aws')
const site = aws && process.env.TEAMPLAY_SITE_URL
const api = aws && process.env.TEAMPLAY_API_URL
if (site || api) {
  if (
    !/^https:\/\/d[a-z0-9]+\.cloudfront\.net\/$/.test(site) ||
    !/^https:\/\/[a-z0-9]+\.lambda-url\.[a-z0-9-]+\.on\.aws\/$/.test(api)
  )
    throw new Error('Expected the CloudFront and Lambda URLs from the Teamplay stack.')
}
if (!aws && !existsSync(manifest)) {
  await build()
} else {
  // Only the Vite client output goes into the public asset map.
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
      define: {
        'import.meta.env.VITE_HOSTED': 'true',
        'import.meta.env.VITE_PLAY_URL': JSON.stringify(api ? api + 'play' : '/play'),
      },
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
  if (aws) {
    // Lambda supplies the Node runtime and DynamoDB SDK. Keep the bundle outside dist.
    await build({
      publicDir: false,
      define: { 'process.env.TEAMPLAY_SITE_ORIGIN': JSON.stringify(site ? new URL(site).origin : '') },
      build: {
        ssr: 'hosting/aws/index.ts',
        target: 'node24',
        outDir: '.aws-build',
        emptyOutDir: true,
        rolldownOptions: { output: { entryFileNames: 'index.mjs' } },
      },
    })
  } else {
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
    mkdirSync('dist/.openai', { recursive: true })
    copyFileSync(manifest, 'dist/' + manifest)
  }
  const entry = aws ? '.aws-build/index.mjs' : 'dist/server/index.js'
  writeFileSync(entry, 'const files = ' + JSON.stringify(files) + ';\n' + readFileSync(entry, 'utf8'))
  if (aws) execFileSync('zip', ['-q', 'game.zip', 'index.mjs'], { cwd: '.aws-build' })
}
