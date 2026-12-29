import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

const api = new URL('/play', process.argv[2])
const site = new URL(process.argv[3] || process.argv[2])
assert.equal(api.protocol, 'https:')
assert.ok(api.hostname.endsWith('.on.aws'))
assert.equal(site.protocol, 'https:')
const cdn = site.origin !== api.origin
if (cdn) assert.ok(site.hostname.endsWith('.cloudfront.net'))
// Allow the new function URL, permissions and code to propagate.
let html
for (let i = 0; i < 15; i++) {
  const res = await fetch(site, { signal: AbortSignal.timeout(12000) })
  html = await res.text()
  if (res.ok && html.includes('<title>Teamplays ·')) break
  await delay(2000)
}
assert.match(html, /<title>Teamplays ·/)
const script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
assert.ok(script)
const client = await fetch(new URL(script, site))
assert.ok(client.ok)
assert.ok((await client.text()).includes(api.href))

if (cdn) {
  const preflight = await fetch(api, {
    method: 'OPTIONS',
    headers: {
      Origin: site.origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  })
  assert.ok(preflight.ok)
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), site.origin)
  assert.match(preflight.headers.get('Access-Control-Allow-Headers'), /content-type/i)
}

async function play(message) {
  const response = await fetch(api, {
    method: 'POST',
    headers: { Origin: site.origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(12000),
  })
  assert.ok(response.ok, 'Game API returned ' + response.status)
  if (cdn) assert.equal(response.headers.get('Access-Control-Allow-Origin'), site.origin)
  return response.json()
}

const { ticket, state } = await play({ action: 'create', mode: 'practice', game: 'poll', profile: null })
assert.ok(ticket && state, 'Could not open a practice room')
try {
  assert.equal(state.phase, 'first')
  assert.equal(state.standings.length, 5)
  assert.equal(state.invite, site.href + '?join=' + ticket.code)
  const resumed = await play({ ...ticket, action: 'resume' })
  assert.equal(resumed.state.code, ticket.code)
} finally {
  assert.deepEqual(await play({ ...ticket, action: 'leave', turn: state.turn }), { left: true })
}
console.log('Teamplays verified at ' + site.href)
