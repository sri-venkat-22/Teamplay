import { handlePlay } from '../http.ts'
import { dynamoRooms } from './dynamo.ts'

declare const files: Record<string, [string, string]>

type UrlEvent = {
  requestContext: { domainName: string; http: { method: string } }
  rawPath: string
  headers: Record<string, string>
  body?: string
  isBase64Encoded?: boolean
}

const store = dynamoRooms(process.env.ROOM_TABLE!)
const security = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}

export async function handler(event: UrlEvent) {
  const {
    domainName,
    http: { method },
  } = event.requestContext
  const path = event.rawPath === '/' ? '/index.html' : event.rawPath
  const api = 'https://' + domainName
  if (path === '/play' && (method === 'POST' || method === 'OPTIONS')) {
    // Send game traffic directly to Lambda, and build invites only from known origins.
    const site = process.env.TEAMPLAY_SITE_ORIGIN
    const fromSite = site && event.headers.origin === site
    const cors: Record<string, string> = { Vary: 'Origin' }
    if (fromSite) cors['Access-Control-Allow-Origin'] = site
    if (method === 'OPTIONS') {
      if (!fromSite || event.headers['access-control-request-method'] !== 'POST')
        return { statusCode: 403, body: '' }
      return {
        statusCode: 204,
        headers: {
          ...cors,
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '7200',
        },
        body: '',
      }
    }
    const headers = new Headers()
    for (const name of ['origin', 'content-type']) {
      if (event.headers[name] !== undefined) headers.set(name, event.headers[name])
    }
    const body = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body
    const request = new Request((fromSite ? site : api) + '/play', { method, headers, body })
    const response = await handlePlay(request, store)
    return {
      statusCode: response.status,
      headers: { ...security, ...cors, ...Object.fromEntries(response.headers) },
      body: await response.text(),
    }
  }
  if (method !== 'GET' && method !== 'HEAD') return { statusCode: 405, body: '' }
  if (!Object.hasOwn(files, path)) return { statusCode: 404, body: 'Page not found' }
  const [type, data] = files[path]
  return {
    statusCode: 200,
    headers: {
      ...security,
      'Content-Security-Policy': `default-src 'self'; connect-src 'self' ${api}; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'`,
      'Content-Type': type,
      'Cache-Control': path === '/index.html' ? 'no-store' : 'public, max-age=3600',
    },
    isBase64Encoded: true,
    body: method === 'HEAD' ? '' : data,
  }
}
