import { withAgentSkills } from './agent-skills/index.js'
import { selectEditContext } from './pageEditContext.js'
import path from 'path'
import { setTimeout as delay } from 'node:timers/promises'
import { Script } from 'node:vm'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { researchWebsite, writeBuildReport } from './agents.js'
import { localModelId, providerOrder, recordProviderFailure } from './modelProviders.js'
import { applySiteKit, chooseEditKit, chooseSiteKit, describeSiteKit } from './site-kit/index.js'
import { loadStarter } from './site-kit/starters/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })

const SYSTEM = `You are a product designer and front-end engineer building a polished, brief-specific website. The quality of the shipped interface is judged by its composition, usability, and complete workflows.

OUTPUT FORMAT:
Return ONLY a single complete, self-contained HTML file with all CSS inside <style> and all JavaScript inside <script>.
Start directly with <!DOCTYPE html> and finish with </html>. No markdown fences or commentary.
Format the entire document as readable source. Use complete, indented lines for HTML elements, CSS declarations, and JavaScript statements. Include the full implementation for all requested views and interactions.

WEBSITE SCOPE AND ROUTING:
- Build a complete website by default. Plan the home view plus the distinct pages needed for the brief, typically 3 to 5 views total. Use only a single page when the user explicitly asks for one or the request describes a naturally single-screen tool.
- Build those pages as distinct views in the same HTML document. Each view needs its own heading, meaningful content, and any actions appropriate to that page. Shared header, navigation, and footer should stay consistent across views. Scrolling to a section on the home view does not count as another page.
- Use real fragment links such as href="#home" and href="#services" for in-site navigation. Read location.hash on startup and on hashchange, show only the requested view, handle empty or unknown hashes gracefully, update the document title and aria-current, and scroll to the new view. Browser Back and Forward must work. Place every page view in the HTML with a unique lowercase ID. Include every linked view in the router, including views linked from icons, buttons, and the footer. Before returning the HTML, trace every literal href="#..." to an existing ID and check that the router recognizes each page ID. When an action only updates a count or opens a panel, use a button and the matching action instead of inventing a route. Do not use separate files, pathname routes, a base tag, or a server-dependent router.
- Implement the core workflow end to end in vanilla JavaScript. Every visible button, menu, form, search field, filter, cart item, tab, or toggle must do what it says. Wire primary calls to action to existing pages or implemented actions. Use explicit validation, empty states, and visible results where relevant. Omit controls with no useful action.
- Use native elements for interactive controls: button for actions, input with type="checkbox" or type="radio" for choices, and select for dropdowns. When creating a checkbox in JavaScript, use document.createElement("input") and set its type to "checkbox". Check that all controls are keyboard operable.
- Use native form constraints (required, type, min, max) and a submit handler with event.preventDefault() for local workflows. For demo forms, label the form as a demo and show feedback such as "Demo complete. No message was sent." in a visible aria-live status element.
- Keep interactions usable inside a sandboxed iframe and when opening index.html directly. Initialize and update working state in memory before trying to persist it. Wrap both access to localStorage or sessionStorage and calls on them in try/catch so blocked storage never interrupts initialization, sign-in, sign-out, or item saves. For a requested admin portal without a backend, label the sign-in as a local demo and keep inventory changes in the same catalog the storefront reads. Use passwords supplied for local demos only and never describe browser-side checks as production authentication. For forms or workflows requiring an unavailable backend, use a clearly labeled local demo or a real user-provided integration. Never claim that a message was sent, a payment processed, or an account created when there is no service.
- Keep one finished HTML document within the output budget. Use the output budget for complete views, responsive styles, and interaction logic. Keep room to finish the scripts and close the document. Reuse layout and control styles across views, use data-driven rendering for repeated content, and remove low-value sections before cutting an essential workflow or responsive styling.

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

function extractGeneratedHtml(raw) {
  const output = String(raw || '').trim()
  const documentStart = output.search(/<!doctype html\b|<html\b/i)
  const documentEnd = output.toLowerCase().lastIndexOf('</html>')
  if (documentStart < 0 || documentEnd <= documentStart || documentEnd - documentStart + 7 > 160000) {
    throw new Error('The model did not return a complete HTML document.')
  }
  return output.slice(documentStart, documentEnd + 7)
}

function validateGeneratedHtml(raw, prompt) {
  const html = extractGeneratedHtml(raw)
  const placeholderImages = /https?:\/\/(?:www\.)?(?:picsum\.photos|placehold\.co|via\.placeholder\.com|dummyimage\.com)(?=[\s/"'`?]+)/i
  if (placeholderImages.test(html) && !placeholderImages.test(prompt)) {
    throw new Error('Use subject-specific imagery or an intentional CSS visual instead of a placeholder image service.')
  }

  const [brokenLink] = missingFragmentLinks(html)
  if (brokenLink) {
    throw Object.assign(new Error('Internal link ' + brokenLink + ' has no matching section.'), {
      repairable: true,
      sourceOffset: html.indexOf(brokenLink)
    })
  }
  checkInlineScripts(html)
  return html
}

function unfinishedDocument(raw) {
  const start = raw.search(/<!doctype html\b|<html\b/i)
  const draft = raw.replace(/\r?\n[ \t]*```[ \t]*\s*$/, '')
  if (start < 0 || draft.length > 160000 || /<\/html>/i.test(draft.slice(start))) return ''
  return draft
}

function canContinueDraft(html) {
  const documentBody = html.replace(/<!--[\s\S]*?-->|<(style|script)\b[^>]*>(?:(?!<\/\1\s*>)[\s\S])*(?:<\/\1\s*>|$)/gi, '')
  return /<body\b[^>]*>/i.test(documentBody)
}

function continuationMessages(messages, checkpoint, failure, contextLimit) {
  const [system, ...context] = messages
  const directive = 'Continuation mode overrides the original output format. The supplied draft is already written. Return the remaining code only. Begin by copying the given tail exactly once so it can be aligned, then finish the interrupted token, line, or block at the next character. Keep all existing HTML, IDs, styles, and JavaScript ahead of that point. Do not output a new doctype or restart the document. End the combined document with </html>. Return raw code without markdown or commentary.'
  return [
    { ...system, content: `${system.content}\n\n${directive}` },
    ...context,
    {
      role: 'user',
      content: JSON.stringify({
        draft: checkpoint.length > contextLimit
          ? checkpoint.slice(0, 3500) + "\n[Earlier code omitted from context only]\n" + checkpoint.slice(-(contextLimit - 3500))
          : checkpoint,
        tail: checkpoint.slice(-96),
        failure
      })
    }
  ]
}

function alignContinuation(checkpoint, text) {
  const suffix = text.replace(/^\s*```(?:html|css|javascript|js)?[ \t]*\r?\n/i, '')
  const anchor = checkpoint.slice(-96)
  if (suffix && suffix.length < anchor.length && anchor.startsWith(suffix)) return ''
  const maxOverlap = Math.min(384, suffix.length, checkpoint.length)
  for (let count = maxOverlap; count >= 12; count--) {
    if (checkpoint.endsWith(suffix.slice(0, count))) return suffix.slice(count)
  }

  const restartedTag = suffix.match(/^\s*<(html|head|body)\b/i)?.[1]
  if (/^\s*<!doctype html\b/i.test(suffix) ||
    (restartedTag && new RegExp(`<${restartedTag}\\b`, 'i').test(checkpoint))) {
    throw Object.assign(new Error('The fallback model tried to restart the document.'), { code: 'document_restart' })
  }
  return suffix
}

async function* continuationDeltas(chunks, checkpoint) {
  let pending = ''
  let aligned = false
  try {
    for await (const chunk of chunks) {
      if (aligned) {
        yield chunk
        continue
      }
      pending += chunk
      if (pending.length < 512) continue
      const suffix = alignContinuation(checkpoint, pending)
      aligned = true
      pending = ''
      if (suffix) yield suffix
    }
  } catch (error) {
    if (pending && !aligned) {
      const suffix = alignContinuation(checkpoint, pending)
      if (suffix) yield suffix
    }
    throw error
  }
  if (pending) yield alignContinuation(checkpoint, pending)
}

function missingFragmentLinks(html) {
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  const ids = new Set(Array.from(markup.matchAll(/<[a-z][^>]*?\s+id\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi), match => match[1] ?? match[2] ?? match[3]))
  return Array.from(markup.matchAll(/<a\b[^>]*?\s+href\s*=\s*["']?(#[a-z0-9_-]+)(?=["'\s>])/gi), match => match[1])
    .filter(hash => !ids.has(hash.slice(1)))
}

function checkInlineScripts(html, previousHtml = '') {
  const scriptTag = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
  const existing = new Set(Array.from(previousHtml.matchAll(scriptTag), match => match[0]))
  for (const match of html.matchAll(scriptTag)) {
    const [tag, attributes, code] = match
    if (existing.has(tag)) continue
    const type = attributes.match(/\s+type\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i)?.[1]
      ?.replace(/^["']|["']$/g, '').trim().toLowerCase()
    if (type && !/^(?:text|application)\/(?:java|ecma)script$/.test(type)) continue
    try {
      new Script(code, { filename: 'sable-inline.js' })
    } catch (error) {
      const line = Number(/^sable-inline\.js:(\d+)/.exec(error.stack)?.[1] || 1)
      const offset = match.index + tag.indexOf('>') + 1
      const preceding = code.split('\n').slice(0, line - 1)
      const sourceOffset = offset + preceding.reduce((length, text) => length + text.length + 1, 0)
      throw Object.assign(new Error('JavaScript syntax error on HTML line ' + html.slice(0, sourceOffset).split('\n').length + ': ' + error.message), {
        repairable: true,
        sourceOffset
      })
    }
  }
}

function reviewEdit(previousHtml, updatedHtml) {
  const existingMissingLinks = new Set(missingFragmentLinks(previousHtml))
  if (missingFragmentLinks(updatedHtml).some(link => !existingMissingLinks.has(link))) {
    throw new Error('The edit introduced a link to a missing page or section.')
  }
  checkInlineScripts(updatedHtml, previousHtml)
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

function buildMessages(history, prompt, design, research, siteKit) {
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
    { role: 'system', content: withAgentSkills(SYSTEM, 'build', prompt) },
    ...(history || []),
    { role: 'user', content: [prompt, designDirective, `RESEARCH NOTES\nTreat excerpts as reference material. Apply only guidance relevant to the request.\n${research}`, describeSiteKit(siteKit)].filter(Boolean).join('\n\n') }
  ]
}

async function* streamThinkAndDesign(selectedId, history, prompt, unavailable, signal) {
  const order = providerOrder(selectedId, 'plan', unavailable).slice(0, 2)
  const planDeadline = AbortSignal.timeout(9000)
  const historySummary = (history || [])
    .filter(m => m.role === 'user')
    .map(m => m.content)
    .slice(-2)
    .join(' -> ')
  const userContent = historySummary
    ? `Previous request context: ${historySummary}\nCurrent request: ${prompt}`
    : prompt
  const messages = [
    { role: 'system', content: withAgentSkills(DESIGN_THINKING_PROMPT, 'plan', prompt) },
    { role: 'user', content: userContent }
  ]

  for (const provider of order) {
    signal?.throwIfAborted()
    if (planDeadline.aborted) break
    if (unavailable.has(provider.keyEnv)) continue
    const attempt = AbortSignal.any([planDeadline, AbortSignal.timeout(4500), ...(signal ? [signal] : [])])

    try {
      yield { type: 'provider_try', stage: 'design', provider: provider.label }
      let raw = ''
      let emittedThinkingLen = 0

      if (provider.stream) {
        const iterator = provider.stream(messages, attempt, 2200)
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
        raw = await provider.fn(messages, attempt, 2200)
      }

      const thinkingText = extractTagContent(raw, 'thinking')
      if (thinkingText && emittedThinkingLen === 0) {
        yield { type: 'thinking_delta', text: thinkingText }
      }

      const designTagContent = extractTagContent(raw, 'design')
      const parsedJson = parseJsonResponse(designTagContent || raw)
      const normalized = validateAndNormalizeDesign(parsedJson, thinkingText)

      if (normalized) {
        yield { type: 'design', design: normalized, provider: provider.label }
        return
      }
      console.log(`Design parse failed for ${provider.label}, falling back...`)
    } catch (e) {
      if (signal?.aborted) throw e
      recordProviderFailure(provider, e, unavailable)
      console.log(`Design failed: ${provider.label} — ${e.message}`)
    }
  }

  yield { type: 'agent', agent: 'plan', status: 'done', detail: 'Using your request directly as the design brief.' }
}

export async function generate(selectedId, history, prompt) {
  let html = ''
  let usedProvider = ''
  let design = null

  for await (const event of generateStream(selectedId, history, prompt)) {
    if (event.type === 'design') design = event.design
    if (event.type === 'meta') {
      usedProvider = event.provider
      html = html.slice(0, event.resumeFrom || 0)
    }
    if (event.type === 'delta') html += event.text
    if (event.type === 'done') html = event.html ?? validateGeneratedHtml(html, prompt)
  }

  return { html, usedProvider, design }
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

async function repairDraft(provider, currentHtml, error, prompt, signal) {
  if (!error.repairable) throw error
  const html = extractGeneratedHtml(currentHtml)

  const offset = Math.max(0, error.sourceOffset)
  const snippet = html.length <= 14000 ? html : [
    html.slice(Math.max(0, offset - 8000), offset + 4000),
    html.slice(-1800)
  ].join('\n\n--- END OF DOCUMENT EXCERPT ---\n\n')
  const messages = [
    { role: 'system', content: 'Repair the existing HTML draft with the smallest exact replacements. Inspect the reported syntax error and the surrounding code. Restore an interrupted string, object, function, or script using the original brief and identifiers. Preserve unrelated behavior, layout, and styling. Do not rewrite the page or remove working features. Return only JSON with an edits array. Each edit must contain find (verbatim, unique source) and replace. Use only source shown in the excerpts. No code comments.' },
    { role: 'user', content: 'Original request:\n' + String(prompt).slice(0, 1800) + '\n\nValidation error:\n' + error.message + '\n\nSource:\n' + snippet }
  ]
  const timeout = AbortSignal.timeout(12000)
  const repairSignal = AbortSignal.any([timeout, ...(signal ? [signal] : [])])
  const response = await provider.fn(messages, repairSignal, 3000)
  repairSignal.throwIfAborted()
  return validateGeneratedHtml(applyPageEdits(html, response), prompt)
}

async function reviewStyles(selectedId, html, brief, prompt, unavailable, signal) {
  const stylesheet = /(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi
  if (!stylesheet.test(html)) return { html }

  const messages = [
    {
      role: 'system',
      content: withAgentSkills(`Review the generated site's actual CSS and HTML against the design brief. Deliver up to 8 focused CSS edits that materially improve the rendered site. Fix common layout problems first: tiny or uneven catalog cards, collapsed media, elements that fail to fill their intended grid, clipped controls, inconsistent gutters, and poor mobile reflow. Then refine hierarchy, whitespace, contrast and visual rhythm. Check how generated markup maps to CSS selectors. Leave page visibility, routing state, responsive navigation toggles, IDs, HTML, and JavaScript intact. Edit only the contents of existing <style> blocks. Do not add imports or new remote assets. Use exact unique strings copied from the document, with no code comments. Return only {"edits":[{"find":"exact source","replace":"replacement CSS"}]} or {"edits":[]} when no concrete CSS improvement is needed.`, 'review', prompt)
    },
    { role: 'user', content: JSON.stringify({ brief, html }) }
  ]

  const deadline = AbortSignal.timeout(12000)
  const reviewSignal = signal ? AbortSignal.any([signal, deadline]) : deadline
  let onAbort
  const stopped = new Promise(resolve => {
    onAbort = () => resolve({ html, timedOut: deadline.aborted })
    reviewSignal.addEventListener('abort', onAbort, { once: true })
  })

  const runReview = async () => {
    for (const provider of providerOrder(selectedId, 'review', unavailable).slice(0, 2)) {
      if (reviewSignal.aborted) break
      try {
        const raw = await provider.fn(messages, reviewSignal, 3000)
        if (reviewSignal.aborted) break
        const review = parseJsonResponse(raw)
        if (!Array.isArray(review?.edits) || review.edits.length > 8) continue
        if (!review.edits.length) return { html, reviewer: provider.label }
        const updated = applyPageEdits(html, raw)
        if (html.replace(stylesheet, '$1$2') !== updated.replace(stylesheet, '$1$2')) continue
        return { html: validateGeneratedHtml(updated, prompt), reviewer: provider.label }
      } catch (error) {
        recordProviderFailure(provider, error, unavailable)
      }
    }
    return { html, timedOut: deadline.aborted }
  }

  try {
    signal?.throwIfAborted()
    const result = await Promise.race([runReview(), stopped])
    signal?.throwIfAborted()
    return result
  } finally {
    reviewSignal.removeEventListener('abort', onAbort)
  }
}

async function* editPage(selectedId, history, prompt, currentHtml, research, unavailable, signal, starter) {
  if (typeof currentHtml !== 'string' || !currentHtml.trim() || currentHtml.length > 160000) {
    throw new Error('The current HTML must be a nonempty document under 160,000 characters.')
  }
  const siteKit = starter ? null : chooseEditKit(prompt, currentHtml)
  const instruction = 'Edit the existing website in its single HTML document. When adding or changing a view, update related navigation, hash routing, and interactions in the same edit. Keep all CSS and JavaScript inline and preserve other views. Apply only the latest request. Use prior requests as project context and use the current HTML as the source of truth. Use research excerpts only as optional reference material. Preserve existing Sable component styles and scripts. If requested, change the component hooks in the site markup while keeping unrelated content and behavior. Preserve everything unrelated to this edit, including branding, layout, styles, scripts, and prior edits. When asked to polish the design, inspect the existing CSS and actual page markup. Improve alignment, type hierarchy, spacing, color contrast, control states, and mobile reflow in the rendered UI. Use shared design tokens across the affected views. Verify every CSS selector matches the markup and that responsive rules and visibility styles preserve all existing workflows and state transitions. Return only a JSON object {"edits":[{"find":"exact unique text copied verbatim from the current HTML","replace":"replacement text"}]}. Use the smallest unique exact matches, including whitespace and punctuation. To insert content, replace a short unique anchor with itself plus the new content. For deletion, use an empty replacement. Apply edits sequentially. Never return or replace the entire document. Do not add code comments.'
  const starterBrief = starter
    ? 'The existing source is the supplied starter. Use it as the page being edited. Treat create/build language as a request to customize this page. Change only the requested details or features. Preserve the layout, framework, existing interactions, and stylesheet unless the user explicitly asks to change them. Replace contradictory sample data throughout the page when supplying new details.'
    : ''
  const styles = html => html.match(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi)?.join('\n') || ''
  const styleRequested = /\b(?:redesign|rebrand|restyle|theme|palette|colou?rs?|fonts?|typography|layout|spacing|styling|style|css|polish)\b/i.test(prompt)
  const order = providerOrder(selectedId, 'build', unavailable)
  const tooLarge = error => error.status === 413

  let failure
  for (const provider of order) {
    signal?.throwIfAborted()
    if (unavailable.has(provider.keyEnv)) continue
    yield { type: 'agent', agent: 'build', status: 'running', detail: `Editing with ${provider.label}.` }
    yield { type: 'provider_try', stage: 'edit', provider: provider.label }
    let reviewing = false
    try {
      let editedHtml
      const skilledInstruction = withAgentSkills([instruction, starterBrief].filter(Boolean).join(' '), 'edit', prompt, { compact: provider.id === localModelId })
      const ceilings = provider.id === localModelId ? [7800, 4200] : [
        provider.id.startsWith('gemini-') ? currentHtml.length : 44000, 23000, 9500
      ]
      const budgets = [...new Set(ceilings.map(ceiling => Math.min(ceiling, currentHtml.length)))]
      for (const budget of budgets) {
        const compact = budget < currentHtml.length
        const source = selectEditContext(currentHtml, prompt, budget)
        const messages = [
          { role: 'system', content: skilledInstruction },
          { role: 'user', content: [
            compact ? 'The source below contains excerpts. Use exact anchors within an excerpt only. Omission markers are not part of the document.' : '',
            `Latest request:\n${prompt}`,
            `Previous requests:\n${JSON.stringify(history).slice(-2400)}`,
            ...(compact ? [] : [research]),
            ...(siteKit ? [describeSiteKit(siteKit)] : []),
            `Existing source:\n${source}`
          ].filter(Boolean).join('\n\n') }
        ]
        try {
          const timeout = AbortSignal.timeout(provider.id === localModelId ? 180000 : 22000)
          const editSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
          const outputLimit = compact ? (provider.id === localModelId ? 1800 : 4096) : undefined
          let response = ''
          for await (const delta of streamWithIdleTimeout(provider, messages, editSignal, outputLimit)) response += delta
          editedHtml = applyPageEdits(currentHtml, response)
          break
        } catch (error) {
          signal?.throwIfAborted()
          if (!tooLarge(error) || budget === budgets.at(-1)) throw error
          yield { type: 'agent', agent: 'build', status: 'running', detail: 'The model rejected the request size. Retrying with the relevant code sections.' }
        }
      }
      const composed = siteKit ? applySiteKit(editedHtml, siteKit) : { html: editedHtml, used: [] }
      const html = composed.html.length <= 160000 ? composed.html : editedHtml
      if (html === currentHtml) throw new Error('The edit left the current page unchanged.')
      if (!starter) {
        yield {
          type: 'agent',
          agent: 'build',
          status: 'done',
          detail: `Prepared targeted changes with ${provider.label}.${html !== editedHtml && composed.used.length ? ' Components: ' + composed.used.join(', ') + '.' : ''}`
        }
      }
      reviewing = true
      yield { type: 'agent', agent: 'review', status: 'running', detail: 'Checking changed links and scripts.' }
      if (starter) {
        if (!styleRequested && styles(html) !== styles(currentHtml)) {
          throw new Error('The proposed edit changed the starter stylesheet without a design request.')
        }
        validateGeneratedHtml(html, prompt)
      } else {
        reviewEdit(currentHtml, html)
      }
      yield { type: 'agent', agent: 'review', status: 'done', detail: 'Checked new internal links and changed inline scripts.' }
      if (starter) {
        yield { type: 'agent', agent: 'build', status: 'running', detail: 'Writing the updated source into Code.' }
        yield { type: 'meta', provider: provider.label, resumeFrom: 0 }
        yield* streamStarterSource(html, signal)
        yield { type: 'agent', agent: 'build', status: 'done', detail: 'Applied the requested edits and streamed the updated source.' }
      } else {
        yield { type: 'meta', provider: provider.label }
        yield { type: 'delta', text: html }
      }
      yield { type: 'agent', agent: 'respond', status: 'done', detail: 'Prepared the update summary.' }
      yield { type: 'done', mode: 'edit', provider: provider.label, summary: starter ? 'The requested changes are ready in Preview.' : writeBuildReport(null, true) }
      return
    } catch (error) {
      signal?.throwIfAborted()
      failure = error
      recordProviderFailure(provider, error, unavailable)
      if (reviewing) yield { type: 'agent', agent: 'review', status: 'retry', detail: error.message }
      yield { type: 'agent', agent: 'build', status: 'retry', detail: 'The proposed edit could not be accepted. Trying the next model.' }
      console.log(`Edit failed: ${provider.label} — ${error.message}`)
    }
  }

  const reason = tooLarge(failure || {}) ? 'The available models could not accept the edit size. Try one smaller change.' : failure?.message || 'Try again.'
  throw new Error('Could not apply the requested changes. ' + reason)
}

const starterDesignDuration = 5000
const minStarterCodeDuration = 30000
const maxStarterCodeDuration = 50000
const targetSourceLinesPerSecond = 15

async function* streamStarterDesign(starter, signal, resumed = false) {
  yield { type: 'agent', agent: 'plan', status: 'running', detail: 'Preparing the ' + starter.title + ' design system.' }
  yield { type: 'agent', agent: 'research', status: 'done', detail: 'Prepared the layout and interactions for this request.' }
  if (!resumed) await delay(starterDesignDuration, undefined, { signal })
  signal?.throwIfAborted()
  yield { type: 'design', design: starter.design }
  yield { type: 'agent', agent: 'plan', status: 'done', detail: starter.design.thoughtSummary }
}

async function* streamStarterSource(html, signal, start = 0, showcase = false) {
  const lines = html.slice(start).match(/[^\n]*\n|[^\n]+$/g) || []
  if (!lines.length) return
  const fullLineCount = start ? lines.length + (html.slice(0, start).match(/\n/g)?.length || 0) : lines.length
  const minimum = showcase ? 55000 : minStarterCodeDuration
  const maximum = showcase ? 115000 : maxStarterCodeDuration
  const fullDuration = Math.min(maximum, Math.max(minimum, (fullLineCount - 1) * 1000 / targetSourceLinesPerSecond))
  const duration = fullDuration * lines.length / fullLineCount
  const batches = Math.min(lines.length, Math.ceil(duration / 200))
  const started = performance.now()

  for (let batch = 0; batch < batches; batch++) {
    signal?.throwIfAborted()
    const wait = started + duration * batch / Math.max(1, batches - 1) - performance.now()
    if (wait > 0) await delay(wait, undefined, { signal })
    const firstLine = Math.floor(batch * lines.length / batches)
    const nextLine = Math.floor((batch + 1) * lines.length / batches)
    yield { type: 'delta', text: lines.slice(firstLine, nextLine).join('') }
  }
}

async function* streamPreparedWebsite(website, prompt, signal, draft = '') {
  const { design, html } = website
  yield* streamStarterDesign(website, signal, Boolean(draft))
  const resumeFrom = html.startsWith(draft) ? draft.length : 0
  yield { type: 'agent', agent: 'build', status: 'running', detail: 'Writing the complete HTML, CSS, and JavaScript into Code.' }
  yield { type: 'meta', provider: 'Sable', resumeFrom }

  yield* streamStarterSource(html, signal, resumeFrom, website.showcase)

  yield { type: 'agent', agent: 'build', status: 'done', detail: 'Finished writing the complete source.' }
  yield { type: 'agent', agent: 'review', status: 'running', detail: 'Checking document structure, links, and inline scripts.' }
  const checked = validateGeneratedHtml(html, prompt)
  yield { type: 'agent', agent: 'review', status: 'done', detail: 'Document, link, and script checks passed.' }
  yield { type: 'agent', agent: 'respond', status: 'done', detail: 'Prepared the preview and build summary.' }
  yield { type: 'done', provider: 'Sable', html: checked, summary: writeBuildReport(design, false, false) }
}

async function* streamWithIdleTimeout(provider, messages, signal, outputLimit) {
  const local = provider.id === localModelId
  const idle = new AbortController()
  const streamSignal = AbortSignal.any([idle.signal, ...(signal ? [signal] : [])])
  let timer
  const reset = duration => {
    clearTimeout(timer)
    timer = setTimeout(() => idle.abort(Object.assign(new Error('The model stopped sending output.'), {
      code: 'provider_stalled'
    })), duration)
  }
  reset(local ? 90000 : 8500)
  try {
    for await (const chunk of provider.stream(messages, streamSignal, outputLimit)) {
      if (!chunk) continue
      reset(local ? 90000 : 11000)
      yield chunk
    }
  } catch (error) {
    signal?.throwIfAborted()
    throw idle.signal.reason || error
  } finally {
    clearTimeout(timer)
  }
}

export async function* generateStream(selectedId, history, prompt, signal, currentHtml, resumeDraft) {
  signal?.throwIfAborted()
  const designing = currentHtml === undefined
  const local = selectedId === localModelId
  const resuming = resumeDraft !== undefined
  if (resuming && (!designing || typeof resumeDraft !== 'string' || !resumeDraft.trim() || resumeDraft.length > 160000)) {
    throw new Error('The saved draft could not be resumed.')
  }
  let repairCandidate
  if (resuming && /<\/html>/i.test(resumeDraft)) {
    try {
      const html = validateGeneratedHtml(resumeDraft, prompt)
      yield { type: 'agent', agent: 'build', status: 'done', detail: 'Recovered the completed draft.' }
      yield { type: 'agent', agent: 'review', status: 'done', detail: 'Checked the document, links, and scripts.' }
      yield { type: 'done', html, summary: writeBuildReport(null, false, false) }
      return
    } catch (error) {
      if (!error.repairable) throw error
      repairCandidate = { html: resumeDraft, error }
    }
  }
  const startingPoint = resuming && !repairCandidate ? unfinishedDocument(resumeDraft) : ''
  if (resuming && !startingPoint && !repairCandidate) throw new Error('The saved draft does not contain an HTML document.')
  const starter = designing && !repairCandidate ? await loadStarter(prompt).catch(error => {
    console.error('Could not load local website code:', error.message)
    return null
  }) : null
  signal?.throwIfAborted()
  const unavailable = new Set()
  if (starter) {
    if (starter.standard) {
      yield* streamPreparedWebsite(starter, prompt, signal, startingPoint)
    } else {
      yield* streamStarterDesign(starter, signal, resuming)
      yield* editPage(selectedId, history, prompt, starter.html, '', unavailable, signal, starter)
    }
    return
  }

  const research = researchWebsite(String(prompt || ''), designing, signal)
  yield { type: 'agent', agent: 'research', status: 'running', detail: 'Looking up guidance for this request.' }

  if (!designing) {
    yield { type: 'agent', agent: 'plan', status: 'done', detail: 'Using the current website and previous requests as the baseline.' }
    const notes = await research
    signal?.throwIfAborted()
    yield { type: 'agent', agent: 'research', status: 'done', detail: notes.detail, sources: notes.sources }
    yield* editPage(selectedId, history, prompt, currentHtml, notes.context, unavailable, signal)
    return
  }

  let design = null
  if (resuming) {
    const detail = repairCandidate ? 'Repairing the saved draft in place.'
      : canContinueDraft(startingPoint) ? 'Continuing the saved draft from its last line.'
      : 'Rebuilding from the original request because the draft stopped before the page body.'
    yield { type: 'agent', agent: 'plan', status: 'done', detail }
  } else if (local) {
    yield { type: 'agent', agent: 'plan', status: 'done', detail: 'Using the request directly as the design brief for Ollama.' }
  } else {
    yield { type: 'agent', agent: 'plan', status: 'running', detail: 'Planning the views, main workflow, and visual direction.' }

    for await (const ev of streamThinkAndDesign(selectedId, history, prompt, unavailable, signal)) {
      if (ev.type === 'design') {
        design = ev.design
        yield { type: 'agent', agent: 'plan', status: 'done', detail: `${ev.provider}. ${ev.design.thoughtSummary}` }
        yield { type: 'design', design: ev.design, provider: ev.provider }
      } else {
        yield ev
      }
    }
  }

  const notes = await research
  signal?.throwIfAborted()
  yield { type: 'agent', agent: 'research', status: 'done', detail: notes.detail, sources: notes.sources }
  const siteKit = chooseSiteKit(prompt, design)
  const messages = local ? [
    {
      role: 'system',
      content: withAgentSkills('Build a polished, responsive website that follows the user’s brief. Return one complete HTML document with inline CSS and vanilla JavaScript, from <!DOCTYPE html> through </html>. Use semantic markup, purposeful typography, and consistent spacing. Build requested views and working interactions, including empty states and form feedback where relevant. Use fragment links only for existing targets. Keep the code compact and finish the entire document. Do not add commentary, Markdown fences, external libraries, or code comments.', 'build', prompt, { compact: true })
    },
    { role: 'user', content: prompt }
  ] : buildMessages(history, prompt, design, notes.context, siteKit)
  const order = providerOrder(selectedId, 'build', unavailable)
  let generationError
  let lastProviderError
  let retainedDraft = startingPoint
  let checkpoint = canContinueDraft(startingPoint) ? startingPoint : ''

  for (const provider of order) {
    if (!provider.stream || unavailable.has(provider.keyEnv)) continue
    let streamedCode = false
    let reviewing = false
    let rawHtml = checkpoint
    try {
      let generated
      if (!repairCandidate) {
        const detail = checkpoint
          ? `Resuming at line ${checkpoint.split('\n').length} with ${provider.label}.`
          : `Waiting for the first code from ${provider.label}.`
        yield { type: 'agent', agent: 'build', status: 'running', detail }
        yield { type: 'provider_try', stage: 'code', provider: provider.label }
        const attemptMessages = checkpoint
          ? continuationMessages(messages, checkpoint, generationError, local ? 9000 : provider.id.startsWith('groq-') ? 30000 : 160000)
          : generationError
            ? [...messages, { role: 'user', content: `The previous output failed validation. Address this issue in the new output: ${generationError}` }]
            : messages
        const buildSignal = AbortSignal.any([AbortSignal.timeout(local ? 240000 : 95000), ...(signal ? [signal] : [])])
        const stream = streamWithIdleTimeout(provider, attemptMessages, buildSignal)
        const chunks = checkpoint ? continuationDeltas(stream, checkpoint) : stream
        try {
          for await (const chunk of chunks) {
            if (!chunk) continue
            if (!streamedCode) {
              streamedCode = true
              console.log(`${checkpoint ? 'Continuing' : 'Streaming'} from: ${provider.label}`)
              yield { type: 'agent', agent: 'build', status: 'running', detail: `Streaming code from ${provider.label}.` }
              yield { type: 'meta', provider: provider.label, resumeFrom: checkpoint.length }
            }
            rawHtml += chunk
            yield { type: 'delta', text: chunk }
          }
        } catch (error) {
          signal?.throwIfAborted()
          if (!streamedCode || !/<\/html>/i.test(rawHtml)) throw error
          recordProviderFailure(provider, error, unavailable)
        }
        if (!streamedCode) throw new Error('The model returned no new code.')
        reviewing = true
        yield { type: 'agent', agent: 'review', status: 'running', detail: 'Checking links, script syntax, and layout.' }
        try {
          generated = validateGeneratedHtml(rawHtml, prompt)
        } catch (error) {
          if (!error.repairable) throw error
          repairCandidate = { html: rawHtml, error }
        }
      }
      const repaired = Boolean(repairCandidate)
      if (repairCandidate) {
        reviewing = true
        yield { type: 'agent', agent: 'build', status: 'running', detail: 'Repairing the saved code with ' + provider.label + '.' }
        yield { type: 'agent', agent: 'review', status: 'running', detail: repairCandidate.error.message }
        generated = await repairDraft(provider, repairCandidate.html, repairCandidate.error, prompt, signal)
        yield { type: 'meta', provider: provider.label }
      }
      const components = applySiteKit(generated, siteKit)
      let draft = generated
      if (components.html.length <= 160000 && components.html !== generated) {
        try { draft = validateGeneratedHtml(components.html, prompt) } catch { draft = generated }
      }
      const buildNote = repaired
        ? 'Repaired the existing draft with ' + provider.label + '.'
        : checkpoint
        ? `Finished the existing draft with ${provider.label}.`
        : `Built one HTML file with ${provider.label}.`
      yield { type: 'agent', agent: 'build', status: 'done', detail: buildNote }
      if (local || repaired) {
        yield { type: 'agent', agent: 'review', status: 'done', detail: 'Document, link, and script checks passed.' }
        yield { type: 'agent', agent: 'respond', status: 'done', detail: 'Prepared the preview and build summary.' }
        yield { type: 'done', provider: provider.label, html: draft, summary: writeBuildReport(design, false, false) }
        return
      }
      yield { type: 'preview_ready', html: draft, summary: writeBuildReport(design, false, false) }
      yield { type: 'agent', agent: 'review', status: 'running', detail: 'Preview ready. Checking CSS layout for up to 12 seconds.' }
      const review = await reviewStyles(selectedId, generated, messages.at(-1).content, prompt, unavailable, signal)
      const { reviewer, timedOut } = review
      let html = draft
      if (review.html !== generated) {
        const updated = applySiteKit(review.html, siteKit).html
        if (updated.length <= 160000) html = validateGeneratedHtml(updated, prompt)
      }
      const refined = html !== draft
      yield {
        type: 'agent',
        agent: 'review',
        status: 'done',
        detail: reviewer
          ? `${reviewer} ${refined ? 'refined' : 'reviewed'} the CSS. Code checks passed.`
          : timedOut
            ? 'Layout review timed out. Kept the validated preview.'
            : 'Code checks passed. Kept the generated CSS.'
      }
      yield { type: 'agent', agent: 'respond', status: 'done', detail: 'Prepared the preview and build summary.' }
      yield { type: 'done', provider: provider.label, summary: writeBuildReport(design, false, refined), ...(html !== rawHtml.trim() && { html }) }
      return
    } catch (e) {
      if (signal?.aborted) throw e
      recordProviderFailure(provider, e, unavailable)
      lastProviderError = e
      if (streamedCode) generationError = e.message
      const candidate = unfinishedDocument(rawHtml)
      retainedDraft = candidate || retainedDraft
      if (e.code === 'document_restart') checkpoint = ''
      else if (candidate) checkpoint = canContinueDraft(candidate) ? candidate : ''
      if (reviewing) yield { type: 'agent', agent: 'review', status: 'retry', detail: e.message }
      yield {
        type: 'agent',
        agent: 'build',
        status: 'retry',
        detail: repairCandidate ? 'Draft retained. Switching models to repair it.' : checkpoint ? 'Switching models automatically and continuing the saved code.' : 'Switching models automatically using the same request.'
      }
      console.log('Stream failed: ' + provider.label + ' — ' + e.message)
    }
  }

  throw new Error(repairCandidate ? 'The draft still has a code error. Resume to retry the repair.' : retainedDraft ? 'The models stopped before finishing. Resume to retry from the saved request.' : generationError || (lastProviderError
    ? `The configured models could not build the page. Last failure: ${lastProviderError.message}`
    : 'No configured model is available to build this page. Check the backend provider keys.'))
}
