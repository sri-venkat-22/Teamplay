import type { RequestListener } from 'node:http'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const types: Record<string, string> = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
}

type Asset = { type: string; bytes: Buffer; gzip?: Buffer; cache: string }

// The entire production site is under 2 MB. Read and compress it once per process,
// keeping filesystem operations and compression off the game loop during mass joins.
export function site(root = fileURLToPath(new URL('../dist/', import.meta.url))): RequestListener {
  const assets = new Map<string, Asset>()
  if (existsSync(root)) {
    for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
      const ext = extname(file.name)
      const type = types[ext]
      if (!file.isFile() || !type) continue
      const path = join(file.parentPath, file.name)
      const key = '/' + relative(root, path).split(sep).join('/')
      const bytes = readFileSync(path)
      const gzip = ['.html', '.js', '.css', '.svg'].includes(ext) ? gzipSync(bytes) : undefined
      const cache =
        ext === '.html'
          ? 'no-store'
          : /^\/assets\/.*-[\w-]{8,}\.(js|css)$/.test(key)
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=3600'
      assets.set(key, { type, bytes, gzip, cache })
    }
  }
  return (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    )
    const path = (req.url ?? '').split('?')[0]
    const asset = assets.get(path === '/' ? '/index.html' : path)
    if (!asset) {
      res.writeHead(404).end('Page not found')
      return
    }
    const useGzip =
      asset.gzip &&
      req.headers['accept-encoding']
        ?.split(',')
        .some((enc) => /^gzip(\s*;\s*q=(1(\.0+)?|0?\.\d*[1-9]\d*))?$/i.test(enc.trim()))
    if (asset.gzip) res.setHeader('Vary', 'Accept-Encoding')
    if (useGzip) res.setHeader('Content-Encoding', 'gzip')
    const body = useGzip ? asset.gzip! : asset.bytes
    res.writeHead(200, {
      'Content-Type': asset.type,
      'Cache-Control': asset.cache,
      'Content-Length': body.length,
    })
    res.end(req.method === 'HEAD' ? undefined : body)
  }
}
