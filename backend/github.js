import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const directory = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(directory, '.env') })
dotenv.config({ path: path.join(directory, '../.env') })

const GH_API = 'https://api.github.com'
const OAUTH_COOKIE = 'sable_github_oauth'
const SESSION_COOKIE = 'sable_github_session'
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const FLOW_ID = /^[a-f0-9-]{36}$/i
const REPO_NAME = /^[a-z0-9_.-]{1,100}$/i
const production = () => process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)
const configured = () => Boolean(process.env.GITHUB_CLIENT_ID?.trim() && process.env.GITHUB_CLIENT_SECRET?.trim())
const frontend = () => new URL(process.env.GITHUB_FRONTEND_URL || 'http://localhost:5173').origin
const callback = () => new URL(process.env.GITHUB_REDIRECT_URI || 'http://localhost:3001/api/github/callback')
const loopback = hostname => hostname === 'localhost' || hostname === '127.0.0.1'

function allowedOrigin(value) {
  if (value === frontend()) return value
  try {
    const url = new URL(value)
    if (!production() && loopback(url.hostname) && url.protocol === 'http:' && value === url.origin) return url.origin
  } catch {
    return ''
  }
  return ''
}

function encryptionKey(purpose) {
  return createHash('sha256').update(purpose).update('\0').update(process.env.GITHUB_CLIENT_SECRET).digest()
}

function seal(value, purpose) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(purpose), iv)
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url')
}

function unseal(value, purpose) {
  if (!value || typeof value !== 'string' || value.length > 3500 || !configured()) return null
  try {
    const bytes = Buffer.from(value, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(purpose), bytes.subarray(0, 12))
    decipher.setAuthTag(bytes.subarray(12, 28))
    const decoded = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString())
    return decoded.expires > Date.now() ? decoded : null
  } catch {
    return null
  }
}

function readCookie(req, name) {
  const cookie = (req.get('cookie') || '').split(';').map(part => part.trim()).find(part => part.startsWith(name + '='))
  return cookie?.slice(name.length + 1)
}

function cookieOptions(path = '/api/github') {
  return { httpOnly: true, sameSite: 'lax', secure: production() || callback().protocol === 'https:', path }
}

function sessionToken(req) {
  return unseal(readCookie(req, SESSION_COOKIE), SESSION_COOKIE)?.token
}

function finish(res, origin, flow, error = '') {
  const hash = new URLSearchParams({ flow, ...(error ? { error } : { connected: '1' }) })
  return res.set('Cache-Control', 'no-store').redirect(origin + '/github/callback#' + hash)
}

function checkWriteOrigin(req, res) {
  if (allowedOrigin(req.get('origin')) && req.is('application/json')) return true
  res.status(403).json({ error: 'Open Sable to make changes to your GitHub connection.' })
  return false
}

async function requestGithub(endpoint, token, init = {}) {
  const res = await fetch(GH_API + endpoint, {
    ...init,
    signal: AbortSignal.timeout(15000),
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {})
    }
  })
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) }
}

export function githubSession(req, res) {
  res.set('Cache-Control', 'no-store').json({ configured: configured(), connected: Boolean(sessionToken(req)) })
}

export function githubLogin(req, res) {
  const origin = allowedOrigin(req.query.origin) || frontend()
  const flow = typeof req.query.flow === 'string' && FLOW_ID.test(req.query.flow) ? req.query.flow : ''
  if (!configured()) return finish(res, origin, flow, 'GitHub OAuth needs a client ID and client secret in backend/.env.')
  const redirect = callback()
  const app = new URL(origin)
  if (redirect.hostname !== app.hostname || (production() && redirect.protocol !== 'https:')) {
    return finish(res, origin, flow, 'Set the GitHub callback to the same hostname as Sable.')
  }

  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: redirect.href,
    scope: 'repo read:user',
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256'
  })
  const maxAge = 10 * MINUTE
  res.cookie(OAUTH_COOKIE, seal({ origin, flow, state, verifier, expires: Date.now() + maxAge }, OAUTH_COOKIE),
    { ...cookieOptions(redirect.pathname === '/github/callback' ? '/github' : '/api/github'), maxAge })
  return res.set('Cache-Control', 'no-store').redirect('https://github.com/login/oauth/authorize?' + params)
}

export async function githubCallback(req, res) {
  const handshake = unseal(readCookie(req, OAUTH_COOKIE), OAUTH_COOKIE)
  res.clearCookie(OAUTH_COOKIE, cookieOptions(callback().pathname === '/github/callback' ? '/github' : '/api/github'))
  if (!handshake || req.query.state !== handshake.state) {
    return finish(res, handshake?.origin || frontend(), handshake?.flow || '', 'Authorization expired or was invalid. Open GitHub Connect and try again.')
  }
  const { origin, flow, verifier } = handshake
  if (req.query.error === 'access_denied') return finish(res, origin, flow, 'GitHub authorization was declined.')
  if (typeof req.query.code !== 'string') return finish(res, origin, flow, 'GitHub did not return an authorization code.')

  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: req.query.code,
        code_verifier: verifier,
        redirect_uri: callback().href
      })
    })
    const { access_token: token, expires_in: seconds } = await response.json()
    if (!response.ok || typeof token !== 'string' || !token) {
      return finish(res, origin, flow, 'GitHub rejected the authorization. Check the OAuth app settings and try again.')
    }
    const maxAge = Math.min(30 * DAY, Number(seconds) > 0 ? Number(seconds) * 1000 : 30 * DAY)
    res.cookie(SESSION_COOKIE, seal({ token, expires: Date.now() + maxAge }, SESSION_COOKIE), { ...cookieOptions(), maxAge })
    return finish(res, origin, flow)
  } catch {
    return finish(res, origin, flow, 'Could not reach GitHub to finish authorization. Try again.')
  }
}

export function githubLogout(req, res) {
  res.set('Cache-Control', 'no-store')
  if (!checkWriteOrigin(req, res)) return
  res.clearCookie(SESSION_COOKIE, cookieOptions()).json({ connected: false })
}

async function githubRead(req, res, endpoint, format) {
  res.set('Cache-Control', 'no-store')
  const token = sessionToken(req)
  if (!token) return res.status(401).json({ error: 'Connect GitHub to continue.' })
  try {
    const result = await requestGithub(endpoint, token)
    if (result.status === 401) {
      res.clearCookie(SESSION_COOKIE, cookieOptions())
      return res.status(401).json({ error: 'GitHub authorization expired. Connect your account again.' })
    }
    if (!result.ok) return res.status(result.status).json({ error: result.data.message || 'GitHub request failed.' })
    return res.json(format(result.data))
  } catch {
    return res.status(502).json({ error: 'GitHub is unavailable. Try again.' })
  }
}

export const githubUser = (req, res) => githubRead(req, res, '/user', data => ({
  login: data.login,
  avatar_url: data.avatar_url,
  name: data.name || data.login,
  html_url: data.html_url,
  public_repos: data.public_repos,
  private_repos: data.total_private_repos || 0
}))

export const githubRepos = (req, res) => {
  const page = Math.max(1, Math.trunc(Number(req.query.page)) || 1)
  return githubRead(req, res, `/user/repos?sort=updated&per_page=30&page=${page}`, rows => ({
    repos: rows.map(({ name, full_name, html_url, description, private: isPrivate, updated_at, default_branch }) => ({
      name, full_name, html_url, description, private: isPrivate, updated_at, default_branch
    }))
  }))
}

export async function githubPush(req, res) {
  res.set('Cache-Control', 'no-store')
  if (!checkWriteOrigin(req, res)) return
  const token = sessionToken(req)
  if (!token) return res.status(401).json({ error: 'Connect GitHub to continue.' })
  const { name, description, private: isPrivate, html, retry } = req.body || {}
  const repoName = typeof name === 'string' ? name.trim() : ''
  if (!REPO_NAME.test(repoName) || repoName === '.' || repoName === '..') {
    return res.status(400).json({ error: 'Use letters, numbers, dots, hyphens or underscores in the repository name.' })
  }
  if (typeof html !== 'string' || !html.trim()) return res.status(400).json({ error: 'Generate a page before pushing.' })

  const digest = createHash('sha256').update(token).digest('hex')
  const content = Buffer.from(html, 'utf8').toString('base64')
  const contentHash = createHash('sha256').update(html).digest('hex')
  let repo
  let receipt
  try {
    if (retry) {
      receipt = unseal(retry, 'push-retry')
      if (!receipt || receipt.digest !== digest || receipt.contentHash !== contentHash || receipt.name !== repoName) {
        return res.status(400).json({ error: 'This retry expired or the project changed. Use a new repository name.' })
      }
      repo = receipt.repo
      const existing = await requestGithub(`/repos/${repo}/contents/index.html`, token)
      if (existing.ok) {
        if (existing.data.content?.replace(/\s/g, '') !== content) {
          return res.status(409).json({ error: 'This repository already contains a different index.html.', repo_url: 'https://github.com/' + repo })
        }
        return res.json({ repo_url: 'https://github.com/' + repo, file_url: existing.data.html_url })
      }
      if (existing.status !== 404) throw new Error('Could not check the new repository.')
    } else {
      const created = await requestGithub('/user/repos', token, {
        method: 'POST',
        body: JSON.stringify({
          name: repoName,
          description: typeof description === 'string' ? description.slice(0, 350) : 'Built with Sable',
          private: isPrivate !== false,
          auto_init: false
        })
      })
      if (created.status === 401) {
        res.clearCookie(SESSION_COOKIE, cookieOptions())
        return res.status(401).json({ error: 'GitHub authorization expired. Connect your account again.' })
      }
      if (!created.ok) {
        const error = created.data.errors?.[0]?.message || created.data.message || 'Could not create the repository.'
        return res.status(created.status).json({ error })
      }
      repo = created.data.full_name
      receipt = { name: repoName, repo, digest, contentHash, expires: Date.now() + 20 * MINUTE }
    }

    const result = await requestGithub(`/repos/${repo}/contents/index.html`, token, {
      method: 'PUT',
      body: JSON.stringify({ message: 'Add generated website from Sable', content })
    })
    if (!result.ok) throw new Error(result.data.message || 'Could not upload index.html.')
    return res.json({ repo_url: 'https://github.com/' + repo, file_url: result.data.content?.html_url })
  } catch (error) {
    if (!repo || !receipt) return res.status(502).json({ error: 'Could not confirm repository creation. Check GitHub before retrying.' })
    return res.status(502).json({
      error: 'Repository created. Upload was interrupted. ' + error.message,
      repo_url: 'https://github.com/' + repo,
      retry: seal(receipt, 'push-retry')
    })
  }
}
