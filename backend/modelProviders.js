const geminiHost = 'https://generativelanguage.googleapis.com/v1beta/models'
const openRouter = 'https://openrouter.ai/api/v1/chat/completions'
const groq = 'https://api.groq.com/openai/v1/chat/completions'
const sarvam = 'https://api.sarvam.ai/v2/chat/completions'
export const sarvamModelId = 'sarvam-deepseek'

function providerError(status) {
  return Object.assign(new Error(`Provider returned HTTP ${status}.`), { status })
}

async function request(url, headers, body, signal) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal
  })
  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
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
  const { maxTokens = 8192, reasoning, explicitOnly } = options
  const send = (messages, signal, budget, stream) => request(
    url,
    keyEnv ? { Authorization: `Bearer ${process.env[keyEnv]}` } : {},
    { model, messages, max_tokens: budget, stream, ...(reasoning && { reasoning }) },
    signal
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

function geminiProvider(id, label, model) {
  const keyEnv = 'GEMINI_KEY'
  const send = (action, messages, signal, maxTokens, thinkingLevel) => request(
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
      const response = await send('generateContent', messages, signal, maxTokens, 'LOW')
      const data = await response.json()
      return data.candidates?.[0]?.finishReason === 'STOP' ? geminiText(data) : ''
    },
    async *stream(messages, signal, maxTokens = 16384) {
      const response = await send(
        'streamGenerateContent?alt=sse',
        messages,
        signal,
        maxTokens,
        maxTokens >= 8192 ? 'MEDIUM' : 'LOW'
      )
      yield* sseDeltas(response, geminiText, event => event.candidates?.[0]?.finishReason, 'STOP')
    }
  }
}

const providers = [
  openaiProvider(
    sarvamModelId, 'DeepSeek V4.1 Flash (Sarvam)', sarvam, 'SARVAM_API_KEY',
    'deepseekv4.1-flash-1017', { explicitOnly: true }
  ),
  geminiProvider('gemini-hydrogen', 'Gemini 4 Hydrogen', 'gemini-4-hydrogen'),
  geminiProvider('gemini-flash', 'Gemini 3.8 Flash', 'gemini-3.8-flash'),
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
const planningOrder = ['openrouter-nemotron', 'gemini-hydrogen', 'groq-gpt120b', 'gemini-flash']
const roleOrder = {
  plan: planningOrder,
  build: ['gemini-hydrogen', 'gemini-flash', 'openrouter-nemotron', 'groq-gpt120b'],
  review: planningOrder
}

export function listModels() {
  return [
    { id: 'auto-free', label: 'Auto (Free)' },
    ...providers.filter(provider => !provider.explicitOnly || process.env[provider.keyEnv]?.trim())
      .map(({ id, label }) => ({ id, label }))
  ]
}

export function providerOrder(selectedId, role, unavailable) {
  if (selectedId === localModelId) return unavailable.has(localModelId) ? [] : [ollama]
  const preferred = [selectedId, ...roleOrder[role]]
  const ordered = [...new Set([...preferred, ...providersById.keys()])]
  return ordered.map(id => providersById.get(id)).filter(provider =>
    provider && process.env[provider.keyEnv]?.trim() && !unavailable.has(provider.id) &&
    (!provider.explicitOnly || provider.id === selectedId)
  )
}

export function recordProviderFailure(provider, error, unavailable) {
  if ([401, 402, 403, 404, 429].includes(error.status)) unavailable.add(provider.id)
}
