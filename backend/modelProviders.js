const geminiHost = 'https://generativelanguage.googleapis.com/v1beta/models'
const openRouter = 'https://openrouter.ai/api/v1/chat/completions'
const groq = 'https://api.groq.com/openai/v1/chat/completions'
const sarvam = 'https://api.sarvam.ai/v2/chat/completions'
const bazaarLinkHost = 'https://api.bazaarlink.ai/v1'
const bazaarLinkKey = 'BAZAARLINK_API_KEY'
const bazaarLinkPrefix = 'bazaarlink:'
export const sarvamModelId = 'sarvam-deepseek'
export const hmsModelId = 'hms-deepseek-flash-free'

function providerError(status) {
  return Object.assign(new Error(`Provider returned HTTP ${status}.`), { status })
}

async function request(url, headers, body, signal, readErrorCode = false) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal
  })
  if (!response.ok) {
    if (readErrorCode && response.status === 400) {
      const data = await response.json().catch(() => null)
      if (data?.error?.code === 'provider_region_unavailable') {
        throw Object.assign(new Error('This BazaarLink model is unavailable in the key’s routing region.'), {
          status: response.status,
          code: 'provider_region_unavailable'
        })
      }
    } else {
      await response.body?.cancel().catch(() => {})
    }
    throw providerError(response.status)
  }
  return response
}

async function* sseDeltas(res, extract, finishReason, successReason) {
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const lines = buffer.split(/\r?\n/)
      buffer = done ? '' : lines.pop()
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data:')) continue
        const payload = trimmed.slice(5).trim()
        if (!payload) continue
        if (payload === '[DONE]' && successReason === 'stop') return
        let event
        try { event = JSON.parse(payload) } catch { continue }
        if (event?.error) throw providerError(Number(event.error.code) || 502)
        const reason = finishReason(event)
        const delta = extract(event)
        if (delta) yield delta
        if (reason && reason !== successReason) {
          throw new Error('The AI provider ended generation early (' + reason + ').')
        }
        if (reason === successReason) return
      }
      if (done) throw new Error('The AI provider disconnected before finishing.')
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

function openaiProvider(id, label, url, keyEnv, model, options = {}) {
  const { maxTokens = 8192, reasoning, explicitOnly, headers, readErrorCode } = options
  const send = (messages, signal, budget, stream) => request(
    url,
    { ...(keyEnv && { Authorization: `Bearer ${process.env[keyEnv]}` }), ...headers },
    { model, messages, max_tokens: budget, stream, ...(reasoning && { reasoning }) },
    signal,
    readErrorCode
  )

  return {
    id,
    label,
    keyEnv,
    explicitOnly,
    async fn(messages, signal, budget = maxTokens) {
      const data = await (await send(messages, signal, budget, false)).json()
      return data.choices?.[0]?.message?.content || ''
    },
    async *stream(messages, signal, budget = maxTokens) {
      const response = await send(messages, signal, budget, true)
      yield* sseDeltas(
        response,
        event => event.choices?.[0]?.delta?.content || event.choices?.[0]?.text,
        event => event.choices?.[0]?.finish_reason,
        'stop'
      )
    }
  }
}

function geminiBody(messages, maxOutputTokens, thinkingLevel) {
  const systemParts = []
  const contents = []
  for (const { role, content } of messages) {
    if (typeof content !== 'string' || !content) continue
    const part = { text: content }
    if (role === 'system') {
      systemParts.push(part)
      continue
    }
    const geminiRole = role === 'assistant' ? 'model' : 'user'
    const previous = contents.at(-1)
    if (previous?.role === geminiRole) previous.parts.push(part)
    else contents.push({ role: geminiRole, parts: [part] })
  }
  return {
    ...(systemParts.length && { systemInstruction: { parts: systemParts } }),
    contents,
    generationConfig: { maxOutputTokens, thinkingConfig: { thinkingLevel } }
  }
}

function geminiText(event) {
  return event.candidates?.[0]?.content?.parts
    ?.filter(part => !part.thought && typeof part.text === 'string')
    .map(part => part.text).join('') || ''
}

function geminiProvider(id, label, model, thinkingLevel) {
  const keyEnv = 'GEMINI_KEY'
  const send = (action, messages, signal, maxTokens) => request(
    `${geminiHost}/${model}:${action}`,
    { 'x-goog-api-key': process.env[keyEnv] },
    geminiBody(messages, maxTokens, thinkingLevel),
    signal
  )

  return {
    id,
    label,
    keyEnv,
    async fn(messages, signal, maxTokens = 2400) {
      const response = await send('generateContent', messages, signal, maxTokens)
      const data = await response.json()
      return data.candidates?.[0]?.finishReason === 'STOP' ? geminiText(data) : ''
    },
    async *stream(messages, signal, maxTokens = 16384) {
      const response = await send(
        'streamGenerateContent?alt=sse',
        messages,
        signal,
        maxTokens
      )
      yield* sseDeltas(response, geminiText, event => event.candidates?.[0]?.finishReason, 'STOP')
    }
  }
}

const bazaarLinkAutoId = bazaarLinkPrefix + 'auto:free'

function approvedBazaarLinkModels() {
  return new Set((process.env.BAZAARLINK_FREE_MODELS || '').split(',')
    .map(id => id.trim())
    .filter(id => /^[\w./:-]{1,150}$/.test(id) && id.endsWith(':free')))
}

function bazaarLinkProvider(model, name) {
  return openaiProvider(
    bazaarLinkPrefix + model,
    `${name} (BazaarLink · Free)`,
    bazaarLinkHost + '/chat/completions',
    bazaarLinkKey,
    model,
    {
      explicitOnly: model !== 'auto:free',
      headers: { 'X-Free-Fallback': 'false' },
      readErrorCode: true
    }
  )
}

let bazaarLinkCatalog = new Map()
let catalogFreshUntil = 0
let catalogRequest

export async function refreshBazaarLinkCatalog() {
  const key = process.env[bazaarLinkKey]?.trim()
  const approved = approvedBazaarLinkModels()
  if (!key || !approved.size || Date.now() < catalogFreshUntil) return
  if (!catalogRequest) {
    catalogRequest = (async () => {
      try {
        const response = await fetch(bazaarLinkHost + '/models', {
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(5000)
        })
        if (!response.ok) {
          await response.body?.cancel().catch(() => {})
          throw providerError(response.status)
        }
        const { data } = await response.json()
        if (!Array.isArray(data)) throw new Error('Unexpected BazaarLink model catalog.')
        const models = data.filter(model => approved.has(model?.id) &&
          model.architecture?.input_modalities?.includes('text') &&
          model.architecture?.output_modalities?.includes('text'))
        bazaarLinkCatalog = new Map(models.map(model => {
          const name = typeof model.name === 'string' ? model.name.replace(/\s*\(free\)$/i, '').trim() : ''
          const provider = bazaarLinkProvider(model.id, name || model.id)
          return [provider.id, provider]
        }))
        catalogFreshUntil = Date.now() + 5 * 60_000
      } catch {
        catalogFreshUntil = Date.now() + 15_000
      } finally {
        catalogRequest = undefined
      }
    })()
  }
  await catalogRequest
}

export function isBazaarLinkModel(id) {
  return typeof id === 'string' && id.startsWith(bazaarLinkPrefix)
}

export async function isBazaarLinkModelAvailable(id) {
  if (!isBazaarLinkModel(id)) return true
  if (!process.env[bazaarLinkKey]?.trim() || !approvedBazaarLinkModels().has(id.slice(bazaarLinkPrefix.length))) return false
  if (!bazaarLinkCatalog.has(id)) await refreshBazaarLinkCatalog()
  return bazaarLinkCatalog.has(id)
}

const geminiLiteId = 'gemini-flash-lite'
const gemini31LiteId = 'gemini-3.1-flash-lite'

const providers = [
  openaiProvider(
    hmsModelId, 'DeepSeek V4.1 Flash (100milionseek · Free)', 'https://100milionseek.top/v1/chat/completions',
    'HMS_API_KEY', 'deepseek-v4.1-flash-free', { explicitOnly: true }
  ),
  openaiProvider(
    sarvamModelId, 'DeepSeek V4.1 Flash (Sarvam)', sarvam, 'SARVAM_API_KEY',
    'deepseekv4.1-flash-1017', { explicitOnly: true }
  ),
  geminiProvider(gemini31LiteId, 'Gemini 3.1 Flash-Lite', gemini31LiteId, 'MINIMAL'),
  geminiProvider(geminiLiteId, 'Gemini 3.5 Flash-Lite', 'gemini-3.5-flash-lite', 'MINIMAL'),
  openaiProvider(
    'openrouter-nemotron', 'Nemotron 3 Ultra 550B (Free)', openRouter, 'OPENROUTER_KEY',
    'nvidia/nemotron-3-ultra-550b-a55b:free', { maxTokens: 12288, reasoning: { effort: 'none' } }
  ),
  openaiProvider('groq-gpt120b', 'GPT-OSS 120B (Groq)', groq, 'GROQ_KEY', 'openai/gpt-oss-120b'),
  openaiProvider('groq-qwen', 'Qwen 3.8 27B (Groq)', groq, 'GROQ_KEY', 'qwen/qwen3.8-27b'),
  openaiProvider('groq-gpt20b', 'GPT-OSS 20B (Groq)', groq, 'GROQ_KEY', 'openai/gpt-oss-20b')
]

const ollama = openaiProvider(
  'ollama-local', 'Qwen2.5 Coder 7B (Ollama Local)',
  'http://127.0.0.1:11434/v1/chat/completions', null, 'qwen2.5-coder:7b'
)

export const localModelId = ollama.id
export const localModel = { id: ollama.id, label: ollama.label }

const providersById = new Map(providers.map(provider => [provider.id, provider]))
// These routes completed the streaming HTML check. Keep the larger Groq model as the first fallback.
const readyModelIds = [geminiLiteId, 'groq-gpt120b', gemini31LiteId, 'groq-gpt20b']
// Slow routes can be selected explicitly without delaying Auto builds.
const selectableModelIds = [...readyModelIds, 'openrouter-nemotron']
const cooldowns = new Map()

function isReady(provider, unavailable) {
  return Boolean(process.env[provider.keyEnv]?.trim()) &&
    !unavailable.has(provider.keyEnv) && !unavailable.has(provider.id) &&
    (cooldowns.get(provider.id) || 0) <= Date.now() &&
    (cooldowns.get(provider.keyEnv) || 0) <= Date.now()
}

export function listModels() {
  const unavailable = new Set()
  const models = selectableModelIds.map(id => providersById.get(id)).filter(provider => isReady(provider, unavailable))
  return [{ id: 'auto-free', label: 'Auto (Free)' }, ...models.map(({ id, label }) => ({ id, label }))]
}

export function providerOrder(selectedId, role, unavailable) {
  if (selectedId === localModelId) return unavailable.has(localModelId) ? [] : [ollama]
  const preferred = selectableModelIds.includes(selectedId) ? [selectedId, ...readyModelIds] : readyModelIds
  return [...new Set(preferred)].map(id => providersById.get(id)).filter(provider => isReady(provider, unavailable))
}

export function recordProviderFailure(provider, error, unavailable) {
  if ([401, 402].includes(error.status) && provider.keyEnv) {
    unavailable.add(provider.keyEnv)
    cooldowns.set(provider.keyEnv, Date.now() + 120000)
  }
  if ([403, 404, 429].includes(error.status) || error.status >= 500 || error.code === 'provider_stalled') {
    cooldowns.set(provider.id, Date.now() + (error.status === 429 ? 60000 : 20000))
  }

  if ([401, 402, 403, 404, 429].includes(error.status) || error.code === 'provider_region_unavailable' ||
      (provider.id === bazaarLinkAutoId && error.status >= 500)) unavailable.add(provider.id)
}
