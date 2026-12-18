import crypto from 'crypto'

const defaultPublicOrigin = 'https://sable-dev.vercel.app'
const localPublishHosts = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])
const publishedSlug = /^[a-z0-9-]+-[a-f0-9]{8}$/

function publicOrigin() {
  const url = new URL(process.env.PUBLISH_PUBLIC_ORIGIN?.trim() || defaultPublicOrigin)
  if (url.protocol !== 'https:' || url.username || url.password || localPublishHosts.has(url.hostname)) {
    throw new Error('Publishing requires a public HTTPS origin')
  }
  return url.origin
}

async function publishOnHostedSable(origin, title, html) {
  const response = await fetch(new URL('/api/publish', origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, html }),
    signal: AbortSignal.timeout(20000),
    redirect: 'error'
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || 'The hosted publisher could not deploy this project')
  if (typeof data?.slug !== 'string' || !publishedSlug.test(data.slug)) {
    throw new Error('The hosted publisher did not return a deployment link')
  }
  return data.slug
}

const config = () => ({
  url: (process.env.PUBLISH_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, ''),
  key: process.env.PUBLISH_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
})

const request = async (path, init = {}) => {
  const { url, key } = config()
  if (!url || !key) throw new Error('Publishing is not configured')
  const res = await fetch(`${url}/rest/v1/${path}`, {
    signal: AbortSignal.timeout(10000),
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(init.headers || {})
    }
  })
  const data = await res.json().catch(() => [])
  if (!res.ok) throw new Error(data?.message || 'Could not publish this project')
  return data
}

const toSlug = (value) => String(value || 'project')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 42) || 'project'

// Legacy deployments have no project ID. Match exact source, never just a title.
const contentId = html => crypto.createHash('sha256').update(html).digest('hex')
const publicLink = slug => ({ slug, url: new URL('/deployed/' + slug, publicOrigin()).href })
let recentIndex
let recentUntil = 0

function indexPublicPages(rows) {
  const links = new Map()
  for (const { slug, html } of rows) {
    if (publishedSlug.test(slug) && html) links.set(contentId(html), slug)
  }
  return links
}

async function findPublished(digest, title) {
  // Cache hashes only. Keep the oldest matching link so printed QRs stay consistent.
  if (!recentIndex || Date.now() >= recentUntil) {
    recentUntil = Date.now() + 60000
    recentIndex = request('published_works?select=slug,html&order=created_at.desc&limit=32')
      .then(rows => ({ links: indexPublicPages(rows), full: rows.length === 32 }))
      .catch(error => { recentIndex = undefined; throw error })
  }
  const { links, full } = await recentIndex
  if (links.has(digest) || !full) return links.get(digest)
  const prefix = toSlug(title)
  const rows = await request('published_works?select=slug,html&slug=like.' + prefix + '-*&order=created_at.desc&limit=32')
  return indexPublicPages(rows).get(digest)
}

export async function lookupPublishedWork(req, res) {
  const { digest, title } = req.body || {}
  if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) {
    return res.status(400).json({ error: 'Invalid version identifier.' })
  }
  try {
    const slug = await findPublished(digest, title)
    res.json(slug ? publicLink(slug) : { url: null })
  } catch {
    res.status(503).json({ error: 'Could not check saved links. Try again.' })
  }
}

export const publishWork = async (req, res) => {
  const { title, html } = req.body || {}
  if (!html) return res.status(400).json({ error: 'Nothing to publish' })
  try {
    const origin = publicOrigin()
    const digest = contentId(String(html))
    const existing = await findPublished(digest, title).catch(() => null)
    if (existing) return res.json(publicLink(existing))
    let slug
    if (!process.env.VERCEL && localPublishHosts.has(req.hostname)) {
      slug = await publishOnHostedSable(origin, title, String(html))
    } else {
      slug = toSlug(title) + '-' + crypto.randomBytes(4).toString('hex')
      await request('published_works', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ slug, html: String(html) })
      })
    }
    recentIndex = undefined
    res.json(publicLink(slug))
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getPublishedWork = async (req, res) => {
  try {
    const slug = encodeURIComponent(String(req.params.slug || ''))
    const rows = await request(`published_works?slug=eq.${slug}&select=html&limit=1`)
    if (!rows[0]?.html) return res.status(404).json({ error: 'Published project not found' })
    res.json({ html: rows[0].html })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
