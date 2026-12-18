import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lookupPublishedWork, publishWork } from '../publish.js'

process.env.PUBLISH_SUPABASE_URL = 'https://storage.example'
process.env.PUBLISH_SUPABASE_SERVICE_ROLE_KEY = 'test-only'
process.env.PUBLISH_PUBLIC_ORIGIN = 'https://sable.example'

function response() {
  return {
    code: 200,
    status(code) { this.code = code; return this },
    json(body) { this.body = body }
  }
}

const html = '<h1>Menu 🥐</h1>'
const digest = createHash('sha256').update(html).digest('hex')
const rows = [
  { slug: 'menu-ffffffff', html },
  { slug: 'menu-aaaaaaaa', html },
  { slug: 'bad/slug-11223344', html }
]

test('rejects a malformed digest before contacting storage', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail())
  const res = response()
  await lookupPublishedWork({ body: { digest: 'bad' } }, res)
  assert.equal(res.code, 400)
  assert.equal(fetch.mock.callCount(), 0)
})

test('returns the older valid link for an exact match and misses edits', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(rows))
  const res = response()
  await lookupPublishedWork({ body: { digest } }, res)
  assert.equal(res.body.url, 'https://sable.example/deployed/menu-aaaaaaaa')
  await lookupPublishedWork({ body: { digest: '0'.repeat(64), title: 'Menu' } }, res)
  assert.equal(res.body.url, null)
})

test('a repeat publish does not create another database row', async t => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    requests.push(options.method || 'GET')
    return Response.json(rows)
  })
  const res = response()
  await publishWork({ hostname: 'sable.example', body: { html } }, res)
  assert.equal(res.body.slug, 'menu-aaaaaaaa')
  assert.equal(requests.includes('POST'), false)
})
