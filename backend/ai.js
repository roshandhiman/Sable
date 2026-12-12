import path from 'path'
import { Script } from 'node:vm'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })

const SYSTEM = `You are a product designer and front-end engineer building a polished, brief-specific website. The quality of the shipped interface is judged by its composition, usability, and complete workflows.

OUTPUT FORMAT:
Return ONLY a single complete, self-contained HTML file with all CSS inside <style> and all JavaScript inside <script>.
Start directly with <!DOCTYPE html> and finish with </html>. No markdown fences or commentary.

WEBSITE SCOPE AND ROUTING:
- Build a complete website by default. Plan the home view plus the distinct pages needed for the brief, typically 3 to 5 views total. Use only a single page when the user explicitly asks for one or the request describes a naturally single-screen tool.
- Build those pages as distinct views in the same HTML document. Each view needs its own heading, meaningful content, and any actions appropriate to that page. Shared header, navigation, and footer should stay consistent across views. Scrolling to a section on the home view does not count as another page.
- Use real fragment links such as href="#home" and href="#services" for in-site navigation. Read location.hash on startup and on hashchange, show only the requested view, handle empty or unknown hashes gracefully, update the document title and aria-current, and scroll to the new view. Browser Back and Forward must work. Place every page view in the HTML with a unique lowercase ID. Include every linked view in the router, including views linked from icons, buttons, and the footer. Before returning the HTML, trace every literal href="#..." to an existing ID and check that the router recognizes each page ID. When an action only updates a count or opens a panel, use a button and the matching action instead of inventing a route. Do not use separate files, pathname routes, a base tag, or a server-dependent router.
- Implement the core workflow end to end in vanilla JavaScript. Every visible button, menu, form, search field, filter, cart item, tab, or toggle must do what it says. Wire primary calls to action to existing pages or implemented actions. Use explicit validation, empty states, and visible results where relevant. Omit controls with no useful action.
- Use native elements for interactive controls: button for actions, input with type="checkbox" or type="radio" for choices, and select for dropdowns. When creating a checkbox in JavaScript, use document.createElement("input") and set its type to "checkbox". Check that all controls are keyboard operable.
- Use native form constraints (required, type, min, max) and a submit handler with event.preventDefault() for local workflows. For demo forms, label the form as a demo and show feedback such as "Demo complete. No message was sent." in a visible aria-live status element.
- Keep interactions usable inside a sandboxed iframe and when opening index.html directly. Initialize and update working state in memory before trying to persist it. Wrap both access to localStorage or sessionStorage and calls on them in try/catch so blocked storage never interrupts initialization, sign-in, sign-out, or item saves. For a requested admin portal without a backend, label the sign-in as a local demo and keep inventory changes in the same catalog the storefront reads. Use passwords supplied for local demos only and never describe browser-side checks as production authentication. For forms or workflows requiring an unavailable backend, use a clearly labeled local demo or a real user-provided integration. Never claim that a message was sent, a payment processed, or an account created when there is no service.
- Keep both design and behavior complete within the output budget. Reuse layout and control styles across views, use data-driven rendering for repeated content, and remove low-value sections before cutting an essential workflow or responsive styling.

DESIGN EXECUTION:

1. COMPOSITION AND ART DIRECTION
   - Apply the supplied art direction as an implementation brief. Turn it into concrete CSS and markup. Honor the user's stated style and content before applying defaults.
   - Match the design to the job. A shop makes products, discovery, and buying prominent. An editorial or portfolio site uses pacing, image crops, and typography to tell a story. An app or admin view leads with the working surface, clear navigation, and compact controls. Give each view a layout appropriate to its use.
   - Establish a shared content grid, page gutters, and alignment anchors before styling sections. Give the first viewport one dominant focal point and keep the primary action visible at common laptop and mobile heights. Make a secondary element visible only when it helps the visitor decide.
   - Give the site one recognizable, brief-specific motif through composition, type, material, or imagery. Repeat it sparingly across views. Prefer one resolved visual idea to multiple decorative effects. Skip boilerplate hero badges, assorted feature tiles, gradient blobs, generic marketing claims, and extra copy whose purpose is merely decorative.

2. TYPOGRAPHY, COLOR, AND COMPONENTS
   - Set a CSS type scale, spacing scale, container widths, and design tokens. Use the supplied display and body families with weights that fit the brief. Use fluid headline sizes and deliberate line breaks, readable body lines, and typography that organizes information at a glance.
   - Apply the background and surface tokens to group content. Use the primary color selectively for meaningful emphasis and actions, with sufficient text contrast on each surface. Use the supporting colors only where they have a purpose. Choose borders, radius, and elevation that suit the visual direction and apply them consistently.
   - Design the reusable parts that the actual workflow needs: navigation, action hierarchy, forms, cards, tables, or filters. Give inputs and buttons consistent dimensions, alignment, spacing, and visible interaction states. Make small-screen touch targets comfortable.
   - Match page density to the task. Storefront pages may be spacious and image-led. Management screens need a clear title, a prominent primary action, readable lists or grids, and obvious feedback near the action. Give loading, empty, invalid, and success states a designed treatment when the workflow can reach them.

3. CONTENT AND IMAGERY
   - Write concise subject-specific copy with descriptive labels and calls to action. Preserve the exact spelling of supplied brand and product names. Proofread visible headings, labels and links before returning the HTML. Keep decorative letterforms separate from readable headings and hide them from assistive technology. Avoid invented endorsements, metrics, addresses, or claims and leave out unnecessary content.
   - When imagery materially improves the brief, allocate space for it at design time. Use provided image URLs or a known direct HTTPS image whose subject fits the content. Never use random imagery or placeholder image services such as Picsum or Placehold.co unless explicitly requested. Do not guess photo IDs or use imagery whose subject you cannot identify. Set intentional crops, image dimensions, and alt text, with a background or fallback that still works when an image cannot load.
   - When the brief supplies no relevant photos and you cannot identify a suitable direct asset, render a deliberate visual treatment using CSS or inline SVG, such as styled garment silhouettes and material swatches for a textile shop or oversized specimens for a type studio. Reserve consistent space for that treatment in catalog and detail views so missing images never collapse the composition. When the user asks for no images, honor it. Preserve the design's focal point at narrow widths.

4. VERIFY THE WORKFLOW AND LAYOUT
   - Check each view from narrow mobile through desktop. Set the mobile hierarchy intentionally, including simplified navigation, grid reflow, and accessible forms. Preserve the key action and meaning at 360px, with no page-wide horizontal overflow.
   - Before returning the code, check the headline and primary action, grid alignment, type contrast, page transitions, and empty and error states. Check that the planned visual idea is visible in the actual markup and CSS for the home view and that secondary views share the same design system.
   - Walk the main workflow using the actual generated controls and data. Test mentally whether changing a selection, submitting a form, or returning to a route shows the expected state. Keep useful feedback close to its trigger.

5. RESPONSIVE, ACCESSIBLE HTML:
   - Include a small CSS reset, semantic landmarks, a useful page title, viewport metadata, and a responsive layout that works from narrow mobile screens through wide desktop.
   - Use fluid type and spacing with clamp() where useful. Prevent horizontal overflow. Reflow navigation, grids, and hero composition cleanly on mobile.
   - Maintain strong text contrast, visible keyboard focus, descriptive accessible labels, correct button/link semantics, and reduced-motion support for animations.
   - Keep the output self-contained: inline CSS and vanilla JavaScript only. No React, build steps, external component libraries, fake controls, or dependencies beyond suitable font/image URLs. Use classic inline scripts with no imports. End JavaScript statements with semicolons to avoid automatic semicolon insertion bugs, especially before a line starting with [ or (. Verify each event handler can run without throwing.
   - Verify script selectors and controls against the actual markup. Check direct hash entry and Back/Forward. Preserve navigation, control feedback, and layout under resizing and route changes.

6. STRICT NO-COMMENT RULE (MANDATORY):
   - NEVER write comments in the code.
   - NO HTML comments (<!-- ... -->).
   - NO CSS comments (/* ... */).
   - NO JavaScript comments (// or /* ... */).
   - Output 100% pure, clean code with zero comments.`

const DESIGN_THINKING_PROMPT = `Create an implementation brief for the requested website. Plan the views and primary workflow, then decide exactly how they should look and behave for this audience. Output only these two blocks in exact order:

<thinking>
Write three short bullets on the visual direction, page flow, and most important interaction. Describe the chosen design instead of listing generic design principles.
</thinking>
<design>
{
  "brandName": "Short 1-3 word brand or project title tailored to the prompt",
  "aesthetic": "2-4 word visual direction",
  "thoughtSummary": "2 concise sentences naming the planned page views and main interaction, plus the design direction.",
  "artDirection": {
    "composition": "Name the first screen focal point and the placement of the main content, action, and supporting elements. Describe one subject-specific visual motif.",
    "visuals": "Specify the imagery or graphic treatment, cropping and palette roles, and the fallback when no suitable image is available.",
    "views": "Name the views and specify a different useful layout for the main secondary view. Describe the shared grid and visual hierarchy.",
    "interaction": "Describe the main path, a useful feedback state, and the mobile reflow of the navigation and key controls."
  },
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
- Write one compact, concrete sentence per artDirection field. Choose intentional grid, scale, surface, and imagery decisions that follow the brief. Generic adjectives alone are insufficient.
- Every palette value MUST be a valid 6-digit hex code like #2563eb. Choose an onSurface color readable on the surface and background.
- Pick real Google Fonts (such as Syne, Space Grotesk, Playfair Display, Fraunces, Bricolage Grotesque, Outfit, Sora, Plus Jakarta Sans, DM Sans, Inter, Manrope, JetBrains Mono, IBM Plex Mono).
- Output NOTHING outside <thinking>...</thinking> and <design>...</design>.`

function validateGeneratedHtml(raw, prompt) {
  const html = String(raw || '').trim().replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/, '').trim()
  if (!/^(?:<!doctype html\b|<html\b)/i.test(html) || !/<\/html>$/i.test(html) || html.length > 160000) {
    throw new Error('The model did not return a complete HTML document.')
  }

  const placeholderImages = /https?:\/\/(?:www\.)?(?:picsum\.photos|placehold\.co|via\.placeholder\.com|dummyimage\.com)(?=[\s/"'`?]+)/i
  if (placeholderImages.test(html) && !placeholderImages.test(prompt)) {
    throw new Error('Use subject-specific imagery or an intentional CSS visual instead of a placeholder image service.')
  }

  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  const ids = new Set(Array.from(markup.matchAll(/<[a-z][^>]*?\s+id\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi), match => match[1] ?? match[2] ?? match[3]))
  for (const [, hash] of markup.matchAll(/<a\b[^>]*?\s+href\s*=\s*["']?(#[a-z0-9_-]+)(?=["'\s>])/gi)) {
    if (!ids.has(hash.slice(1))) throw new Error('The generated website contains a link to a missing page or section.')
  }

  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const type = attributes.match(/\s+type\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i)?.[1]
      ?.replace(/^["']|["']$/g, '').trim().toLowerCase()
    if (type && !/^(?:text|application)\/(?:java|ecma)script$/.test(type)) continue
    try {
      new Script(code)
    } catch {
      throw new Error('The generated website contains a JavaScript syntax error.')
    }
  }
  return html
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

  const artDirection = {}
  for (const field of ['composition', 'visuals', 'views', 'interaction']) {
    const value = rawJson.artDirection?.[field]
    if (typeof value === 'string' && value.trim()) artDirection[field] = value.trim().slice(0, 320)
  }

  return {
    brandName,
    aesthetic,
    artDirection,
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
    ? [
        'DESIGN BRIEF',
        `Brand: ${design.brandName} (${design.aesthetic})`,
        `Typography: ${design.fonts.display.name} ${design.fonts.display.weight} for display, ${design.fonts.body.name} ${design.fonts.body.weight} for body`,
        `Color tokens: primary ${design.palette.primary}, secondary ${design.palette.secondary}, tertiary ${design.palette.tertiary}, canvas ${design.palette.background}, surface ${design.palette.surface}, text ${design.palette.onSurface}, border ${design.palette.outline}`,
        `Plan: ${design.thoughtSummary}`,
        ...Object.entries(design.artDirection).map(([role, direction]) => `${role}: ${direction}`),
        'Implement this direction across the requested views. Use font fallbacks and reuse the color tokens, grid, and controls.'
      ].join('\n')
    : ''
  return [
    { role: 'system', content: SYSTEM },
    ...(history || []),
    { role: 'user', content: [prompt, designDirective].filter(Boolean).join('\n\n') }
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
      const draft = validateGeneratedHtml(rawHtml, prompt)
      const html = await reviewStyles(provider, draft, messages.at(-1).content, prompt)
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

async function reviewStyles(provider, html, brief, prompt, signal) {
  const stylesheet = /(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi
  if (!stylesheet.test(html)) return html

  const messages = [
    {
      role: 'system',
      content: `Review the generated site's actual CSS and HTML against the design brief. Deliver up to 8 focused CSS edits that materially improve the rendered site. Fix common layout problems first: tiny or uneven catalog cards, collapsed media, elements that fail to fill their intended grid, clipped controls, inconsistent gutters, and poor mobile reflow. Then refine hierarchy, whitespace, contrast and visual rhythm. Check how generated markup maps to CSS selectors. Leave page visibility, routing state, responsive navigation toggles, IDs, HTML, and JavaScript intact. Edit only the contents of existing <style> blocks. Do not add imports or new remote assets. Use exact unique strings copied from the document, with no code comments. Return only {"edits":[{"find":"exact source","replace":"replacement CSS"}]} or {"edits":[]} when no concrete CSS improvement is needed.`
    },
    { role: 'user', content: JSON.stringify({ brief, html }) }
  ]

  try {
    const timeout = AbortSignal.timeout(18000)
    const reviewSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
    const raw = await provider.fn(messages, reviewSignal, 2400)
    const review = parseJsonResponse(raw)
    if (!Array.isArray(review?.edits) || !review.edits.length || review.edits.length > 8) return html
    const updated = applyPageEdits(html, raw)
    if (html.replace(stylesheet, '$1$2') !== updated.replace(stylesheet, '$1$2')) return html
    return validateGeneratedHtml(updated, prompt)
  } catch {
    signal?.throwIfAborted()
    return html
  }
}

async function* editPage(selectedId, history, prompt, currentHtml, signal) {
  if (typeof currentHtml !== 'string' || !currentHtml.trim() || currentHtml.length > 160000) {
    throw new Error('The current HTML must be a nonempty document under 160,000 characters.')
  }
  const messages = [
    {
      role: 'system',
      content: 'Edit the existing website in its single HTML document. When adding or changing a view, update related navigation, hash routing, and interactions in the same edit. Keep all CSS and JavaScript inline and preserve other views. Apply only the latest request. Use prior requests as project context and use the current HTML as the source of truth. Preserve everything unrelated to this edit, including branding, layout, styles, scripts, and prior edits. When asked to polish the design, inspect the existing CSS and actual page markup. Improve alignment, type hierarchy, spacing, color contrast, control states, and mobile reflow in the rendered UI. Use shared design tokens across the affected views. Verify every CSS selector matches the markup and that responsive rules and visibility styles preserve all existing workflows and state transitions. Return only a JSON object {"edits":[{"find":"exact unique text copied verbatim from the current HTML","replace":"replacement text"}]}. Use the smallest unique exact matches, including whitespace and punctuation. To insert content, replace a short unique anchor with itself plus the new content. For deletion, use an empty replacement. Apply edits sequentially. Never return or replace the entire document. Do not add code comments.'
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
  let generationError

  for (const provider of order) {
    if (!provider.stream) continue
    let streamedCode = false
    try {
      yield { type: 'provider_try', stage: 'code', provider: provider.label }
      const attemptMessages = generationError
        ? [...messages, { role: 'user', content: `The previous output failed validation. Address this issue in the new output: ${generationError}` }]
        : messages
      const iterator = provider.stream(attemptMessages, signal)
      const first = await iterator.next()
      if (first.done || !first.value) {
        await iterator.return?.()?.catch?.(() => {})
        continue
      }
      streamedCode = true
      console.log(`Streaming from: ${provider.label}`)
      yield { type: 'meta', provider: provider.label }
      let rawHtml = first.value
      yield { type: 'delta', text: first.value }
      for await (const chunk of iterator) {
        if (!chunk) continue
        rawHtml += chunk
        yield { type: 'delta', text: chunk }
      }
      const draft = validateGeneratedHtml(rawHtml, prompt)
      yield { type: 'design_review' }
      const html = await reviewStyles(provider, draft, messages.at(-1).content, prompt, signal)
      yield { type: 'done', provider: provider.label, ...(html !== draft && { html }) }
      return
    } catch (e) {
      if (e.name === 'AbortError' || signal?.aborted) throw e
      if (streamedCode) generationError = e.message
      console.log(`Stream failed: ${provider.label} — ${e.message}`)
    }
  }

  throw new Error(generationError || 'All providers failed')
}

export const modelList = providers.map(p => ({ id: p.id, label: p.label }))
