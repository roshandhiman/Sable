import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shareLink, validLink } from '../../src/lib/shareLinks.js'

const url = 'https://sable.example/deployed/cafe-1234abcd'
const page = { owner: 'alice', projectId: 'one', title: 'Cafe', html: '<p>Menu</p>' }

test('rejects malformed or non-HTTPS deployment links', () => {
  assert.equal(validLink(url), true)
  for (const invalid of [null, 'http://localhost', 'javascript:alert(1)', url + '/extra', url.replace('https:', 'http:')]) {
    assert.equal(validLink(invalid), false)
  }
})

test('lookup sends a digest and title without sending draft HTML', async t => {
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, '/api/publish/lookup')
    const body = JSON.parse(options.body)
    assert.deepEqual(Object.keys(body).sort(), ['digest', 'title'])
    assert.match(body.digest, /^[0-9a-f]{64}$/)
    return Response.json({ url: null })
  })
  assert.equal(await shareLink(page), '')
})

test('cached links are scoped to the owner, project and version', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async path =>
    Response.json({ url: path === '/api/publish' ? url : null }))
  assert.equal(await shareLink(page, true), url)
  assert.equal(await shareLink(page), url)
  assert.equal(fetch.mock.callCount(), 1)
  for (const change of [{ html: 'new menu' }, { owner: 'bob' }, { projectId: 'two' }]) {
    assert.equal(await shareLink({ ...page, ...change }), '')
  }
  assert.equal(fetch.mock.callCount(), 4)
})

test('a failed publish can be retried after reopening Share', async t => {
  const draft = { ...page, projectId: 'retry' }
  let attempts = 0
  t.mock.method(globalThis, 'fetch', async () => {
    if (++attempts === 1) return Response.json({ error: 'offline' }, { status: 503 })
    return Response.json({ url })
  })
  await assert.rejects(shareLink(draft, true), /offline/)
  assert.equal(await shareLink(draft, true), url)
  assert.equal(attempts, 2)
})
