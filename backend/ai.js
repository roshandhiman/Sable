import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })

const SYSTEM = `You are an elite Staff UI/UX Designer and Frontend Engineer (Linear, Apple, Vercel, Stripe). You possess maxed-out UI/UX design skills. You NEVER output generic AI-slop, NEVER use tacky neon gradients, and NEVER output broken images.

OUTPUT FORMAT:
Return ONLY a single complete, self-contained HTML file with all CSS inside <style> and all JavaScript inside <script>.
Start directly with <!DOCTYPE html>. No markdown code blocks, no explanations, no text outside the HTML.

DESIGN PHILOSOPHY & RULES:
1. ART DIRECTION — DISTINCTIVE, BRIEF-LED DESIGN:
   - Treat each prompt as a real creative brief. Identify the audience, product, mood, and primary action, then design specifically for them. Do not force every website into the same template.
   - Honor an explicitly requested style first, including neo-brutalism, editorial, Swiss, Y2K, luxury, playful, minimal, or dark tech. When no style is specified, use a polished contemporary editorial direction with confident typography, purposeful asymmetry, tactile details, and one memorable visual idea.
   - Make neo-brutalism intentional when it fits: strong ink-like borders, hard offset shadows, oversized type, visible grid structure, punchy but controlled color, and tactile hover states. Avoid piling every brutalist trope into one page.
   - Build a coherent palette for the brand and subject. Use a dominant background, strong text contrast, one primary accent, and at most one supporting accent. Acid lime, cobalt, vermilion, or warm paper are options, not defaults. Never use generic purple-blue AI gradients, gratuitous glow, glass cards, or neon decoration.
   - Use real visual hierarchy and deliberate whitespace. Vary section composition, scale, alignment, and rhythm. Use grids, editorial columns, oversized numerals, image crops, graphic shapes, or restrained texture only when they strengthen the idea.
   - Every section should have a clear purpose and visual variation. Avoid repeated rounded-card grids, identical feature tiles, generic dashboards, stock SaaS copy, filler sections, and decorative elements with no role.

2. TYPOGRAPHY AND DETAIL:
   - Choose typography that fits the brief. Load suitable Google Fonts in <head> when appropriate, with sensible system fallbacks. Do not force the same font pair onto every brand.
   - Use a clearly differentiated display face and readable body face. Make the headline memorable through scale, line breaks, weight, or composition rather than excessive effects.
   - Keep body copy readable with comfortable line-height and measure. Use small uppercase labels sparingly for metadata, not as the default for all text.
   - Make buttons, navigation, inputs, focus states, hover states, dividers, borders, and shadows feel like one deliberate design system. Avoid default pill buttons unless they suit the brand.

3. NEVER OUTPUT BROKEN IMAGES (ZERO TOLERANCE):
   - NEVER use placeholder text in <img> src.
   - NEVER output <img src=""> or <img alt="something"> without a working URL.
   - If using images, ONLY use valid, verified Unsplash direct URLs with real query params:
     * Gym / Fitness: https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80
     * Coffee / Cafe: https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80
     * Tech / SaaS: https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80
     * Architecture / Modern: https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80
     * Food / Restaurant: https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80
   - When in doubt, prefer beautiful inline SVG icons, Bento metric stat cards, and interactive UI widgets instead of images.

4. PAGE STRUCTURE AND FUNCTION:
   - Choose page sections based on the actual request and product. Do not add pricing, testimonials, metrics, feature grids, badges, or a multi-column footer unless they make sense for that brief.
   - Make the first viewport immediately communicate what the site is, who it serves, and what to do next. Use a distinct, high-impact hero composition, not a mandatory badge-plus-headline-plus-two-buttons formula.
   - Give each page a logical reading flow, intentional section transitions, and a clear primary action. Make the navigation useful for the sections that actually exist.
   - Include functional interactions when the concept calls for them: working navigation, forms with clear validation/feedback, tabs, filters, accordions, calculators, or toggles. Do not add fake controls or interactions just to satisfy a checklist. Use vanilla JavaScript and ensure interactions work without external frameworks.
   - Use truthful, prompt-provided content. Never invent customer counts, ratings, testimonials, certifications, addresses, or performance claims. When the user has not supplied specifics, use concise non-factual copy rather than fabricated proof.
   - Use suitable, working image URLs only when imagery improves the result. Prefer the verified Unsplash URLs below or create visual interest with CSS and inline SVG. Always set useful alt text and sensible image sizing.

5. RESPONSIVE, ACCESSIBLE, PRODUCTION-QUALITY HTML:
   - Include a small CSS reset, semantic landmarks, a useful page title, viewport metadata, and a responsive layout that works from narrow mobile screens through wide desktop.
   - Use fluid type and spacing with clamp() where useful. Prevent horizontal overflow. Reflow navigation, grids, and hero composition cleanly on mobile.
   - Maintain strong text contrast, visible keyboard focus, descriptive accessible labels, correct button/link semantics, and reduced-motion support for animations.
   - Keep the output self-contained: inline CSS and vanilla JavaScript only. No React, build steps, external component libraries, fake controls, or dependencies beyond suitable font/image URLs.
   - Privately review the finished page at desktop and narrow mobile widths. Check the main action, actual navigation targets, text contrast, spacing rhythm, and alignment. Remove filler copy and any UI that does not help the visitor.
   - Ensure every visible link and control has a sensible, working action. Validate forms client-side and provide visible success/error feedback where relevant.

6. STRICT NO-COMMENT RULE (MANDATORY):
   - NEVER write comments in the code.
   - NO HTML comments (<!-- ... -->).
   - NO CSS comments (/* ... */).
   - NO JavaScript comments (// or /* ... */).
   - Output 100% pure, clean code with zero comments.

7. IN-PAGE ANCHOR LINKS (MANDATORY):
   - All navigation links in the navbar, header, and buttons MUST use in-page hash anchors (e.g., href="#features", href="#pricing", href="#contact").
   - NEVER use relative routes like href="/" or href="/features" or empty hrefs.`

const DESIGN_THINKING_PROMPT = `You are a Principal Brand & Design Systems Architect. Analyze the user's website request, think through the visual direction, typography, and color system, and output ONLY these two blocks in exact order:

<thinking>
Write 3 to 4 short, sharp bullet points explaining your design reasoning for this specific prompt (target audience, visual mood, color psychology, typography pairing, and section layout).
</thinking>
<design>
{
  "brandName": "Short 1-3 word brand or project title tailored to the prompt",
  "aesthetic": "2-4 word visual direction",
  "thoughtSummary": "2 concise sentences summarizing the layout architecture and design system choices.",
  "fonts": {
    "display": { "name": "Real Google Font name suited to this brand", "weight": "700" },
    "body": { "name": "Real Google Font name suited for body copy", "weight": "400" },
    "code": { "name": "Real Google Font monospace name", "weight": "500" }
  },
  "palette": {
    "primary": "#6digithex",
    "primaryContainer": "#6digithex",
    "secondary": "#6digithex",
    "secondaryContainer": "#6digithex",
    "tertiary": "#6digithex",
    "tertiaryContainer": "#6digithex",
    "surface": "#6digithex",
    "surfaceVariant": "#6digithex",
    "background": "#6digithex",
    "onSurface": "#6digithex",
    "outline": "#6digithex",
    "success": "#6digithex",
    "error": "#6digithex",
    "canvasDark": "#6digithex"
  },
  "suggestions": [
    "Specific follow-up refinement 1 for this exact website",
    "Specific follow-up refinement 2 for this exact website",
    "Specific follow-up refinement 3 for this exact website"
  ]
}
</design>

Strict rules:
- Every palette value MUST be a valid 6-digit hex code like #2563eb.
- Pick real Google Fonts (such as Syne, Space Grotesk, Playfair Display, Fraunces, Bricolage Grotesque, Outfit, Sora, Plus Jakarta Sans, DM Sans, Inter, Manrope, JetBrains Mono, IBM Plex Mono).
- Output NOTHING outside <thinking>...</thinking> and <design>...</design>.`

function cleanHtml(raw) {
  if (!raw) return ''
  let cleaned = raw.trim()
  if (cleaned.startsWith('```html')) {
    cleaned = cleaned.replace(/^```html\s*/i, '').replace(/\s*```$/, '')
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '')
  }
  cleaned = cleaned
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[ \t])\/\/[^\r\n]*/gm, '$1')
  return cleaned.trim()
}

function isValidHex(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())
}

function mixHex(hexA, hexB, ratio) {
  const parse = (h) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16)
  ]
  const [r1, g1, b1] = parse(hexA)
  const [r2, g2, b2] = parse(hexB)
  const r = Math.round(r1 * (1 - ratio) + r2 * ratio).toString(16).padStart(2, '0')
  const g = Math.round(g1 * (1 - ratio) + g2 * ratio).toString(16).padStart(2, '0')
  const b = Math.round(b1 * (1 - ratio) + b2 * ratio).toString(16).padStart(2, '0')
  return `#${r}${g}${b}`
}

function validateAndNormalizeDesign(rawJson, thinkingText) {
  if (!rawJson || typeof rawJson !== 'object') return null
  const p = rawJson.palette || {}
  const f = rawJson.fonts || {}
  if (!isValidHex(p.primary) || !isValidHex(p.background) || !isValidHex(p.surface)) {
    return null
  }
  const primary = p.primary.trim()
  const secondary = isValidHex(p.secondary) ? p.secondary.trim() : mixHex(primary, '#64748b', 0.45)
  const tertiary = isValidHex(p.tertiary) ? p.tertiary.trim() : mixHex(primary, '#d97706', 0.55)
  const surface = p.surface.trim()
  const background = p.background.trim()

  const palette = {
    primary,
    primaryContainer: isValidHex(p.primaryContainer) ? p.primaryContainer.trim() : mixHex(primary, '#ffffff', 0.72),
    secondary,
    secondaryContainer: isValidHex(p.secondaryContainer) ? p.secondaryContainer.trim() : mixHex(secondary, '#ffffff', 0.74),
    tertiary,
    tertiaryContainer: isValidHex(p.tertiaryContainer) ? p.tertiaryContainer.trim() : mixHex(tertiary, '#ffffff', 0.76),
    surface,
    surfaceVariant: isValidHex(p.surfaceVariant) ? p.surfaceVariant.trim() : mixHex(surface, '#cbd5e1', 0.35),
    background,
    onSurface: isValidHex(p.onSurface) ? p.onSurface.trim() : '#111827',
    outline: isValidHex(p.outline) ? p.outline.trim() : mixHex(secondary, '#94a3b8', 0.5),
    success: isValidHex(p.success) ? p.success.trim() : '#16a34a',
    error: isValidHex(p.error) ? p.error.trim() : '#dc2626',
    canvasDark: isValidHex(p.canvasDark) ? p.canvasDark.trim() : '#111827'
  }

  const displayName = typeof f.display?.name === 'string' && f.display.name.trim() ? f.display.name.trim() : ''
  const bodyName = typeof f.body?.name === 'string' && f.body.name.trim() ? f.body.name.trim() : ''
  const codeName = typeof f.code?.name === 'string' && f.code.name.trim() ? f.code.name.trim() : 'JetBrains Mono'
  if (!displayName || !bodyName) return null

  const brandName = typeof rawJson.brandName === 'string' && rawJson.brandName.trim() ? rawJson.brandName.trim() : ''
  const aesthetic = typeof rawJson.aesthetic === 'string' && rawJson.aesthetic.trim() ? rawJson.aesthetic.trim() : ''
  if (!brandName || !aesthetic) return null

  const thinkingLines = String(thinkingText || '')
    .split('\n')
    .map(l => l.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter(Boolean)

  return {
    brandName,
    aesthetic,
    thoughtSummary: typeof rawJson.thoughtSummary === 'string' && rawJson.thoughtSummary.trim()
      ? rawJson.thoughtSummary.trim()
      : thinkingLines.slice(0, 2).join(' '),
    thinkingLines,
    fonts: {
      display: { name: displayName, weight: String(f.display?.weight || '700') },
      body: { name: bodyName, weight: String(f.body?.weight || '400') },
      code: { name: codeName, weight: String(f.code?.weight || '500') }
    },
    palette,
    suggestions: Array.isArray(rawJson.suggestions)
      ? rawJson.suggestions.filter(s => typeof s === 'string' && s.trim()).slice(0, 3)
      : []
  }
}

function extractTagContent(text, tag) {
  const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i')
  const match = String(text || '').match(re)
  return match ? match[1].trim() : ''
}

function parseJsonResponse(text) {
  if (!text) return null
  let cleaned = text.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
  const firstBrace = cleaned.indexOf('{')
  const lastBrace = cleaned.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace !== -1) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1)
  }
  try {
    return JSON.parse(cleaned)
  } catch {
    return null
  }
}

async function openaiCall(url, key, model, messages, signal, maxTokens = 8192) {
  if (!key) throw new Error('Missing API key')
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
    signal
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    console.error(`[${model}] ${res.status}:`, err?.error?.message || err?.message || '')
    throw new Error(`${res.status}`)
  }
  const data = await res.json()
  return data.choices[0].message.content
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
        if (event?.error) throw new Error('The AI provider returned a streaming error.')
        const reason = finishReason(event)
        if (reason && reason !== successReason) {
          throw new Error('The AI provider ended generation early (' + reason + ').')
        }
        const delta = extract(event)
        if (delta) yield delta
        if (reason === successReason) return
      }
      if (done) throw new Error('The AI provider disconnected before finishing.')
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

async function* openaiStream(url, key, model, messages, signal, maxTokens = 8192) {
  if (!key) throw new Error('Missing API key')
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens, stream: true }),
    signal
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    console.error(`[${model} stream] ${res.status}:`, err?.error?.message || err?.message || '')
    throw new Error(`${res.status}`)
  }
  yield* sseDeltas(
    res,
    event => event?.choices?.[0]?.delta?.content || event?.choices?.[0]?.text,
    event => event?.choices?.[0]?.finish_reason,
    'stop'
  )
}

async function geminiCall(messages, signal) {
  if (!process.env.GEMINI_KEY) throw new Error('Missing GEMINI_KEY')
  const text = messages.map(m => `${m.role}: ${m.content}`).join('\n')
  const models = ['gemini-2.5-flash', 'gemini-3.6-flash']

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text }] }] }),
          signal
        }
      )
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        console.error(`[gemini] ${model} ${res.status}:`, JSON.stringify(err))
        continue
      }
      const data = await res.json()
      const output = data?.candidates?.[0]?.content?.parts?.[0]?.text
      if (output) return output
    } catch (e) {
      if (e.name === 'AbortError') throw e
      console.error(`[gemini] ${model} error:`, e.message)
    }
  }

  throw new Error('Gemini generation failed')
}

async function* geminiStream(messages, signal) {
  if (!process.env.GEMINI_KEY) throw new Error('Missing GEMINI_KEY')
  const text = messages.map(m => `${m.role}: ${m.content}`).join('\n')
  const models = ['gemini-2.5-flash', 'gemini-3.6-flash']
  let emitted = false

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${process.env.GEMINI_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text }] }] }),
          signal
        }
      )
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        console.error(`[gemini stream] ${model} ${res.status}:`, JSON.stringify(err))
        continue
      }
      const deltas = sseDeltas(
        res,
        event => event?.candidates?.[0]?.content?.parts?.[0]?.text,
        event => event?.candidates?.[0]?.finishReason,
        'STOP'
      )
      for await (const delta of deltas) {
        emitted = true
        yield delta
      }
      if (emitted) return
    } catch (e) {
      if (e.name === 'AbortError' || emitted) throw e
      console.error(`[gemini stream] ${model} error:`, e.message)
    }
  }

  if (!emitted) throw new Error('Gemini generation failed')
}

const legacyAliasMap = {
  'nvidia-llama': 'openrouter-llama',
  'mistral-small': 'mistral-codestral',
  'mistral-large': 'mistral-7b'
}

const openaiProvider = (id, label, url, keyEnv, model) => ({
  id,
  label,
  fn: (m, s, maxTokens) => openaiCall(url, process.env[keyEnv], model, m, s, maxTokens),
  stream: (m, s, maxTokens) => openaiStream(url, process.env[keyEnv], model, m, s, maxTokens)
})

const providers = [
  openaiProvider('groq-gpt120b', 'GPT-OSS 120B (Groq)', 'https://api.groq.com/openai/v1/chat/completions', 'GROQ_KEY', 'openai/gpt-oss-120b'),
  openaiProvider('groq-gpt20b', 'GPT-OSS 20B (Groq)', 'https://api.groq.com/openai/v1/chat/completions', 'GROQ_KEY', 'openai/gpt-oss-20b'),
  openaiProvider('groq-qwen', 'Qwen 3 27B (Groq)', 'https://api.groq.com/openai/v1/chat/completions', 'GROQ_KEY', 'qwen/qwen3.8-27b'),
  openaiProvider('mistral-codestral', 'Codestral (Mistral)', 'https://api.mistral.ai/v1/chat/completions', 'MISTRAL_KEY', 'codestral-latest'),
  openaiProvider('mistral-7b', 'Mistral 7B (Mistral)', 'https://api.mistral.ai/v1/chat/completions', 'MISTRAL_KEY', 'open-mistral-7b'),
  {
    id: 'gemini-flash',
    label: 'Gemini Flash (Google)',
    fn: (m, s) => geminiCall(m, s),
    stream: (m, s) => geminiStream(m, s)
  },
  openaiProvider('openrouter-deepseek', 'DeepSeek V3 (OpenRouter)', 'https://openrouter.ai/api/v1/chat/completions', 'OPENROUTER_KEY', 'deepseek/deepseek-chat-v3-0324'),
  openaiProvider('openrouter-llama', 'Llama 3.3 70B (OpenRouter)', 'https://openrouter.ai/api/v1/chat/completions', 'OPENROUTER_KEY', 'meta-llama/llama-3.3-70b-instruct')
]

function buildMessages(history, prompt, design) {
  const designDirective = design
    ? `\n\nAPPLY THIS EXACT DESIGN SYSTEM:\n- Brand: ${design.brandName} (${design.aesthetic})\n- Display Font: "${design.fonts.display.name}"\n- Body Font: "${design.fonts.body.name}"\n- Code Font: "${design.fonts.code.name}"\n- Primary Color: ${design.palette.primary}\n- Secondary Color: ${design.palette.secondary}\n- Tertiary Color: ${design.palette.tertiary}\n- Background: ${design.palette.background}\n- Surface: ${design.palette.surface}\nLoad these Google Fonts in <head> and use these exact tokens consistently.`
    : ''
  return [
    { role: 'system', content: SYSTEM },
    ...(history || []),
    { role: 'user', content: `${prompt}${designDirective}` }
  ]
}

function providerOrder(selectedId) {
  const targetId = legacyAliasMap[selectedId] || selectedId
  const startIndex = providers.findIndex(p => p.id === targetId)
  const start = startIndex === -1 ? 0 : startIndex
  return [...providers.slice(start), ...providers.slice(0, start)]
}

async function* streamThinkAndDesign(selectedId, history, prompt, signal) {
  const order = providerOrder(selectedId)
  const historySummary = (history || [])
    .filter(m => m.role === 'user')
    .map(m => m.content)
    .slice(-2)
    .join(' -> ')
  const userContent = historySummary
    ? `Previous request context: ${historySummary}\nCurrent request: ${prompt}`
    : prompt
  const messages = [
    { role: 'system', content: DESIGN_THINKING_PROMPT },
    { role: 'user', content: userContent }
  ]

  for (const provider of order) {
    const timeoutController = new AbortController()
    const timer = setTimeout(() => timeoutController.abort(), 16000)
    const onParentAbort = () => timeoutController.abort()
    signal?.addEventListener('abort', onParentAbort, { once: true })

    try {
      yield { type: 'provider_try', stage: 'design', provider: provider.label }
      let raw = ''
      let emittedThinkingLen = 0

      if (provider.stream) {
        const iterator = provider.stream(messages, timeoutController.signal, 1400)
        for await (const chunk of iterator) {
          raw += chunk
          const openIdx = raw.search(/<thinking>/i)
          if (openIdx !== -1) {
            const afterOpen = raw.slice(openIdx + 10)
            const closeIdx = afterOpen.search(/<\/thinking>/i)
            const thinkingSoFar = closeIdx !== -1 ? afterOpen.slice(0, closeIdx) : afterOpen
            const cleanSoFar = thinkingSoFar.replace(/<[^>]*$/, '')
            if (cleanSoFar.length > emittedThinkingLen) {
              const delta = cleanSoFar.slice(emittedThinkingLen)
              emittedThinkingLen = cleanSoFar.length
              yield { type: 'thinking_delta', text: delta }
            }
          }
        }
      } else {
        raw = await provider.fn(messages, timeoutController.signal, 1400)
      }

      const thinkingText = extractTagContent(raw, 'thinking')
      if (thinkingText && emittedThinkingLen === 0) {
        yield { type: 'thinking_delta', text: thinkingText }
      }

      const designTagContent = extractTagContent(raw, 'design')
      const parsedJson = parseJsonResponse(designTagContent || raw)
      const normalized = validateAndNormalizeDesign(parsedJson, thinkingText)

      if (normalized) {
        yield { type: 'design', design: normalized, provider: provider.label, providerId: provider.id }
        return
      }
      console.log(`Design parse failed for ${provider.label}, falling back...`)
    } catch (e) {
      if (signal?.aborted) throw e
      console.log(`Design failed: ${provider.label} — ${e.message}`)
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onParentAbort)
    }
  }

  throw new Error('All AI providers failed to generate a design system')
}

export async function generate(selectedId, history, prompt) {
  let design = null
  let preferredId = selectedId
  for await (const ev of streamThinkAndDesign(selectedId, history, prompt)) {
    if (ev.type === 'design') {
      design = ev.design
      preferredId = ev.providerId
    }
  }

  const messages = buildMessages(history, prompt, design)
  const order = providerOrder(preferredId)

  for (const provider of order) {
    console.log(`Trying: ${provider.label}`)
    try {
      const rawHtml = await provider.fn(messages)
      const html = cleanHtml(rawHtml)
      console.log(`Success: ${provider.label}`)
      return { html, usedProvider: provider.label, design }
    } catch (e) {
      console.log(`Failed: ${provider.label} — ${e.message}`)
      continue
    }
  }

  throw new Error('All providers failed')
}

function applyPageEdits(html, response) {
  const parsed = parseJsonResponse(response)
  if (!Array.isArray(parsed?.edits) || !parsed.edits.length || parsed.edits.length > 40) {
    throw new Error('The model did not return a valid edit.')
  }

  let updated = html
  for (const { find, replace } of parsed.edits) {
    if (typeof find !== 'string' || !find || typeof replace !== 'string' || find === replace || find.trim() === updated.trim()) {
      throw new Error('The model returned an invalid replacement.')
    }
    const start = updated.indexOf(find)
    if (start < 0 || updated.indexOf(find, start + 1) !== -1) {
      throw new Error('A replacement did not uniquely match the current page.')
    }
    updated = updated.slice(0, start) + replace + updated.slice(start + find.length)
  }

  if (updated === html || updated.length > 160000 ||
    !/^(?:<!doctype html\b|<html\b)/i.test(updated.trimStart()) || !/<\/html>\s*$/i.test(updated)) {
    throw new Error('The edit did not produce a complete updated page.')
  }
  return updated
}

async function* editPage(selectedId, history, prompt, currentHtml, signal) {
  if (typeof currentHtml !== 'string' || !currentHtml.trim() || currentHtml.length > 160000) {
    throw new Error('The current HTML must be a nonempty document under 160,000 characters.')
  }
  const messages = [
    {
      role: 'system',
      content: 'Edit the existing single HTML document in place. Apply only the latest request. Use prior requests as project context and use the current HTML as the source of truth. Preserve everything unrelated to this edit, including branding, layout, styles, scripts, and prior edits. When asked to polish the design, improve visual hierarchy, typography, spacing, contrast, and responsive behavior through focused changes to the current design. Return only a JSON object {"edits":[{"find":"exact unique text copied verbatim from the current HTML","replace":"replacement text"}]}. Use the smallest unique exact matches, including whitespace and punctuation. To insert content, replace a short unique anchor with itself plus the new content. For deletion, use an empty replacement. Apply edits sequentially. Never return or replace the entire document. Do not add code comments.'
    },
    { role: 'user', content: JSON.stringify({ previousRequests: history, currentHtml, request: prompt }) }
  ]

  let failure
  for (const provider of providerOrder(selectedId)) {
    signal?.throwIfAborted()
    yield { type: 'provider_try', stage: 'edit', provider: provider.label }
    try {
      let response = ''
      const timeout = AbortSignal.timeout(45000)
      const editSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
      for await (const delta of provider.stream(messages, editSignal)) response += delta
      const html = applyPageEdits(currentHtml, response)
      yield { type: 'meta', provider: provider.label }
      yield { type: 'delta', text: html }
      yield { type: 'done', mode: 'edit', provider: provider.label }
      return
    } catch (error) {
      if (signal?.aborted || error.name === 'AbortError') throw error
      failure = error
      console.log(`Edit failed: ${provider.label} — ${error.message}`)
    }
  }

  throw new Error('Could not apply the edit to the current page. ' + (failure?.message || 'Try again.'))
}

export async function* generateStream(selectedId, history, prompt, signal, currentHtml) {
  if (currentHtml !== undefined) {
    yield* editPage(selectedId, history, prompt, currentHtml, signal)
    return
  }

  let design = null
  let preferredProviderId = selectedId

  for await (const ev of streamThinkAndDesign(selectedId, history, prompt, signal)) {
    if (ev.type === 'design') {
      design = ev.design
      preferredProviderId = ev.providerId
      yield { type: 'design', design: ev.design, provider: ev.provider }
    } else {
      yield ev
    }
  }

  const messages = buildMessages(history, prompt, design)
  const order = providerOrder(preferredProviderId)
  let started = false

  for (const provider of order) {
    if (!provider.stream) continue
    let iterator
    try {
      yield { type: 'provider_try', stage: 'code', provider: provider.label }
      iterator = provider.stream(messages, signal)
      const first = await iterator.next()
      if (first.done || !first.value) {
        await iterator.return?.()?.catch?.(() => {})
        continue
      }
      started = true
      console.log(`Streaming from: ${provider.label}`)
      yield { type: 'meta', provider: provider.label }
      yield { type: 'delta', text: first.value }
      for await (const chunk of iterator) {
        if (chunk) yield { type: 'delta', text: chunk }
      }
      yield { type: 'done', provider: provider.label }
      return
    } catch (e) {
      if (e.name === 'AbortError') throw e
      if (started) {
        yield { type: 'error', message: e.message }
        return
      }
      console.log(`Stream failed: ${provider.label} — ${e.message}`)
      continue
    }
  }

  throw new Error('All providers failed')
}

export const modelList = providers.map(p => ({ id: p.id, label: p.label }))
