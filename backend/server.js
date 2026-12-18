import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })
dotenv.config({ path: path.join(__dirname, '../.env') })

import express from 'express'
import cors from 'cors'
import { isBazaarLinkModelAvailable, listModels, localModelId } from './modelProviders.js'
import { generate, generateStream } from './ai.js'
import { githubSession, githubLogin, githubCallback, githubLogout, githubUser, githubRepos, githubPush } from './github.js'
import { getPublishedWork, lookupPublishedWork, publishWork } from './publish.js'
import { showcaseFile } from './site-kit/.showcase/catalog.js'

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))

const loopback = new Set(['localhost', '127.0.0.1', '::1', '[::1]', '::ffff:127.0.0.1'])

function allowsLocalModel(req) {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') return false
  if (process.env.SABLE_LOCAL_OLLAMA !== '1' && process.env.npm_lifecycle_event !== 'dev' && !process.execArgv.includes('--watch')) return false
  if (!loopback.has(req.hostname) || !loopback.has(req.socket.remoteAddress)) return false
  const origin = req.get('origin')
  if (!origin) return true
  try {
    return loopback.has(new URL(origin).hostname)
  } catch {
    return false
  }
}

const handleModels = (_req, res) => {
  res.set('Cache-Control', 'no-store').json(listModels())
}

const handleGenerate = async (req, res) => {
  const { model, history, prompt } = req.body
  if (model === localModelId && !allowsLocalModel(req)) {
    return res.status(403).json({ error: 'Ollama is available only on the local development server.' })
  }
  if (!await isBazaarLinkModelAvailable(model)) {
    return res.status(400).json({ error: 'This BazaarLink model is unavailable in the current catalog.' })
  }

  try {
    const result = await generate(model, history || [], prompt)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

const handleGenerateStream = async (req, res) => {
  const { model, history, prompt, currentHtml, resumeDraft } = req.body
  if (model === localModelId && !allowsLocalModel(req)) {
    return res.status(403).json({ error: 'Ollama is available only on the local development server.' })
  }
  if (!await isBazaarLinkModelAvailable(model)) {
    return res.status(400).json({ error: 'This BazaarLink model is unavailable in the current catalog.' })
  }

  const controller = new AbortController()
  res.on('close', () => controller.abort())

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  })

  res.flushHeaders()

  const send = (payload) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(payload)}\n\n`)
  }

  try {
    for await (const event of generateStream(model, history || [], prompt, controller.signal, currentHtml, resumeDraft)) {
      send(event)
    }
  } catch (err) {
    if (err.name !== 'AbortError') send({ type: 'error', message: err.message })
  } finally {
    if (!res.writableEnded) {
      res.write('data: [DONE]\n\n')
      res.end()
    }
  }
}

app.get('/models', handleModels)
app.get('/api/models', handleModels)

const localPreviews = new Set(['college-event', 'campus-rides', 'pixel-racer', 'developer-portfolio'])
app.get('/api/preview/:id', (req, res) => {
  if (!allowsLocalModel(req)) return res.sendStatus(404)
  const showcase = showcaseFile(req.params.id)
  if (showcase) return res.sendFile(fileURLToPath(showcase), { dotfiles: 'allow' })
  if (!localPreviews.has(req.params.id)) return res.sendStatus(404)
  res.sendFile(path.join(__dirname, 'site-kit', 'starters', req.params.id, 'index.html'))
})


app.post('/generate', handleGenerate)
app.post('/api/generate', handleGenerate)

app.post('/generate/stream', handleGenerateStream)
app.post('/api/generate/stream', handleGenerateStream)

app.post('/publish', publishWork)
app.post('/api/publish', publishWork)
app.post('/api/publish/lookup', lookupPublishedWork)
app.get('/published/:slug', getPublishedWork)
app.get('/api/published/:slug', getPublishedWork)

app.get('/api/github/session', githubSession)
app.post('/api/github/logout', githubLogout)
app.get('/github/login', githubLogin)
app.get('/api/github/login', githubLogin)
app.get('/github/callback', githubCallback)
app.get('/api/github/callback', githubCallback)
app.get('/github/user', githubUser)
app.get('/api/github/user', githubUser)
app.get('/github/repos', githubRepos)
app.get('/api/github/repos', githubRepos)
app.post('/github/push', githubPush)
app.post('/api/github/push', githubPush)

const port = process.env.PORT || 3001
app.listen(port, () => {
  console.log(`Backend running on port ${port}`)
})
