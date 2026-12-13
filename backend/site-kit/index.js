import { parse } from 'parse5'
import { layouts } from './layouts.js'
import { effects, effectScript } from './effects.js'

const layoutSignals = {
  fitness: /\b(gym|fitness|workout|training studio|personal training|crossfit|strength club)\b/i,
  catalog: /\b(shop|storefront|e-?commerce|catalog|product grid|product collection)\b/i,
  dashboard: /\b(dashboard|admin panel|inventory manager|analytics|management portal)\b/i
}

const effectSignals = {
  reveal: /\b(scroll|on[- ]scroll|reveal|stagger)\b/i,
  grid: /\b(animated background|grid background|animated grid|background motion|background animation|ambient animation)\b/i,
  spotlight: /\b(cursor|spotlight|mouse effects?|pointer effects?)\b/i,
  orbit: /\b(animated svg|svg animation|svg orbit|vector animation|rotating vector)\b/i,
  lift: /\b(hover|cards?|card effects?|interactive tiles)\b/i
}

function words(value) {
  return String(value || '').trim().split(/\s+/).filter(Boolean)
}

function effectAllowed(prompt, key) {
  const noMotion = /\b(?:no|without|disable|remove|skip|avoid)\s+(?:all\s+)?(?:animations?|motion|animated effects?|effects?)\b|\bstatic (?:site|page|design)\b/i
  if (noMotion.test(prompt)) return false
  const disabled = {
    reveal: /\b(?:no|without|disable|remove|skip|avoid)\s+(?:scroll animations?|scroll reveal|reveal animations?)\b/i,
    grid: /\b(?:no|without|disable|remove|skip|avoid)\s+(?:background animations?|animated backgrounds?|background effects?|animated grid)\b/i,
    spotlight: /\b(?:no|without|disable|remove|skip|avoid)\s+(?:custom )?(?:cursors?|spotlight|pointer effects?)\b/i,
    orbit: /\b(?:no|without|disable|remove|skip|avoid)\s+(?:animated svg|svg animations?|orbit)\b/i,
    lift: /\b(?:no|without|disable|remove|skip|avoid)\s+(?:card animations?|hover effects?|card effects?)\b/i
  }
  return !disabled[key].test(prompt)
}

export function chooseSiteKit(prompt, design) {
  const intent = [prompt, design?.brandName, design?.thoughtSummary].filter(Boolean).join(' ')
  const primary = Object.entries(layoutSignals).find(([, pattern]) => pattern.test(prompt))?.[0]
    || Object.entries(layoutSignals).find(([, pattern]) => pattern.test(intent))?.[0]
    || 'editorial'
  const availableLayouts = [primary]
  if (primary !== 'catalog' && layoutSignals.catalog.test(prompt)) availableLayouts.push('catalog')
  if (primary !== 'dashboard' && layoutSignals.dashboard.test(prompt)) availableLayouts.push('dashboard')
  const defaults = {
    fitness: ['reveal', 'grid', 'orbit', 'lift'],
    editorial: ['reveal'],
    catalog: ['reveal', 'lift'],
    dashboard: ['lift']
  }
  const requested = Object.keys(effects).filter(key => effectSignals[key].test(prompt))
  const allowArt = !/\b(?:no|without|avoid)\s+(?:svg|illustrations?|images?|graphics?|visuals?)\b|\btext.only\b/i.test(prompt)
  return {
    layouts: availableLayouts,
    effects: [...new Set([...requested, ...defaults[primary]])].filter(key => effectAllowed(prompt, key)),
    allowArt,
    useBuiltInArt: /\bbuilt[- ]in (?:animated )?(?:svg|art|visual)\b/i.test(prompt)
      || (primary === 'fitness' && !/\b(photos?|images?|pictures?|videos?)\b/i.test(prompt))
  }
}

function* elements(node) {
  if (node.tagName) yield node
  for (const child of node.childNodes || []) yield* elements(child)
}

function attribute(node, name) {
  return node?.attrs?.find(attr => attr.name === name)?.value
}

function isEmpty(node) {
  return (node.childNodes || []).every(child => child.nodeName === '#text' && !child.value.trim())
}

export function chooseEditKit(prompt, html) {
  const requested = Object.keys(effects).filter(key => effectSignals[key].test(prompt))
  const removesEffects = Object.keys(effects).some(key => !effectAllowed(prompt, key))
  if (!requested.length && !removesEffects) return null
  const nodes = elements(parse(html))
  const saved = [...nodes].find(node => node.tagName === 'style' && attribute(node, 'data-sable-kit') !== undefined)
  const existingLayouts = words(attribute(saved, 'data-layouts')).filter(key => Object.hasOwn(layouts, key))
  const existingEffects = words(attribute(saved, 'data-effects')).filter(key => Object.hasOwn(effects, key))
  if (!saved && !requested.some(key => effectAllowed(prompt, key))) return null
  return {
    layouts: existingLayouts,
    effects: [...new Set([...existingEffects, ...requested])].filter(key => effectAllowed(prompt, key)),
    allowArt: attribute(saved, 'data-art') !== 'off'
  }
}

export function describeSiteKit(plan) {
  const layoutNotes = plan.layouts.map(id => `${layouts[id].name}: ${layouts[id].markup}. ${layouts[id].usage}`)
  const effectNotes = plan.effects.map(id => `${effects[id].name}: set data-sable-effect="${id}". ${effects[id].usage}`)
  return [
    'BUILT-IN SABLE COMPONENTS',
    'Use the shown HTML hooks on the real site elements. Sable supplies their CSS and JavaScript after generation. Keep the main layout, colors, content, and working interactions in the one-file site. Reuse these effects and avoid writing duplicate animations or cursor scripts.',
    'The built-in visuals accept --sable-accent from your theme. Put focal text in data-sable-copy, not in the art slot. Modify component defaults through CSS variables when the brief calls for it.',
    ...(plan.allowArt ? [] : ['Omit optional art slots and all decorative imagery.']),
    ...(plan.useBuiltInArt ? ['Leave the built-in art slot completely empty. Sable inserts the requested visual.'] : []),
    'For a split hero, copy and art must be two direct children of the same marked section. Put the main heading in the copy child.',
    ...layoutNotes,
    ...effectNotes
  ].join('\n')
}

function containsHeading(node) {
  return [...elements(node)].some(child => child.tagName === 'h1')
}

function findHero(nodes) {
  const lead = nodes.find(node => node.tagName === 'h1')
  let nearestSection
  for (let node = lead?.parentNode; node && !['main', 'body'].includes(node.tagName); node = node.parentNode) {
    if (!node.sourceCodeLocation?.startTag) continue
    if (/(?:^|\s)(?:hero|[\w-]+-hero)(?:\s|$)/i.test(attribute(node, 'class') || '')) return node
    if (!nearestSection && node.tagName === 'section') nearestSection = node
  }
  return nearestSection
}

function arrangeHero(html, plan, nodes) {
  if (!plan.allowArt || !layouts[plan.layouts[0]]?.art) return html
  const hero = nodes.find(node => attribute(node, 'data-sable-layout') === plan.layouts[0] && containsHeading(node))
    || findHero(nodes)
  const location = hero?.sourceCodeLocation
  const layout = attribute(hero, 'data-sable-layout')
  if (!location?.endTag || (layout && layout !== plan.layouts[0])) return html

  const children = hero.childNodes.filter(node => node.tagName)
  if (children.some(node => attribute(node, 'class') === 'sable-kit-hero-grid')) return html
  const copy = children.find(node => attribute(node, 'data-sable-copy') !== undefined)
  const art = children.find(node => attribute(node, 'data-sable-art') !== undefined)
  const start = location.startTag.endOffset
  const end = location.endTag.startOffset
  let content = html.slice(start, end)
  if (!copy || !art) {
    if (!plan.useBuiltInArt || copy || children.some(node => ['section', 'footer', 'main'].includes(node.tagName))) return html
    const visual = art || children.find(node => node.tagName === 'svg')
    if (visual?.sourceCodeLocation) {
      content = html.slice(start, visual.sourceCodeLocation.startOffset) + html.slice(visual.sourceCodeLocation.endOffset, end)
    }
    content = '<div data-sable-copy>' + content + '</div><div data-sable-art></div>'
  }
  return html.slice(0, start) + '<div class="sable-kit-hero-grid">' + content + '</div>' + html.slice(end)
}

export function applySiteKit(html, plan) {
  let nodes = [...elements(parse(html, { sourceCodeLocationInfo: true }))]
  const arranged = arrangeHero(html, plan, nodes)
  if (arranged !== html) {
    html = arranged
    nodes = [...elements(parse(html, { sourceCodeLocationInfo: true }))]
  }
  const head = nodes.find(node => node.tagName === 'head')
  const body = nodes.find(node => node.tagName === 'body')
  if (!body) return { html, used: [] }
  const content = [...elements(body)].filter(node => node !== body && node.sourceCodeLocation?.startTag)
  const edits = []
  const effectHooks = new Map()
  const usedLayouts = new Set()
  const usedEffects = new Set()
  const queue = (start, end, text) => edits.push({ start, end, text })

  const addAttribute = (node, name, value) => {
    const location = node.sourceCodeLocation
    const previous = location.attrs?.[name]
    const text = `${name}="${value}"`
    if (previous) queue(previous.startOffset, previous.endOffset, text)
    else {
      const offset = location.startTag.endOffset - 1
      queue(offset, offset, ' ' + text)
    }
  }

  for (const node of nodes) {
    const managed = ['style', 'script'].includes(node.tagName) && attribute(node, 'data-sable-kit') !== undefined
    const art = node.tagName === 'svg' && attribute(node, 'data-sable-kit-art') !== undefined
    if (!managed && !art) continue
    const location = node.sourceCodeLocation
    if (!location) continue
    const { startOffset, endOffset } = location
    const start = managed && html[startOffset - 1] === '\n' ? startOffset - 1 : startOffset
    const end = managed && html[endOffset] === '\n' ? endOffset + 1 : endOffset
    queue(start, end, '')
  }

  const hero = findHero(content)
  const markedLayouts = content.filter(node => {
    const id = attribute(node, 'data-sable-layout')
    if (!plan.layouts.includes(id)) return false
    if (!layouts[id].art || containsHeading(node)) return true
    const marker = node.sourceCodeLocation.attrs?.['data-sable-layout']
    if (marker) queue(marker.startOffset, marker.endOffset, '')
    return false
  })
  let markedHero = markedLayouts.find(node => layouts[attribute(node, 'data-sable-layout')].art)
  const primary = plan.layouts[0]
  if (!markedHero && hero && layouts[primary]?.art && attribute(hero, 'data-sable-layout') === undefined) {
    addAttribute(hero, 'data-sable-layout', primary)
    markedHero = hero
    markedLayouts.push(hero)
  }

  for (const id of plan.layouts) {
    if (!['catalog', 'dashboard'].includes(id) || markedLayouts.some(node => attribute(node, 'data-sable-layout') === id)) continue
    const gridPattern = id === 'catalog' ? /\b(?:product|catalog|collection)-grid\b/i : /\b(?:dashboard|stats|metrics)-grid\b/i
    const grid = content.find(node => gridPattern.test(attribute(node, 'class') || ''))
    const section = grid?.parentNode
    if (!section?.sourceCodeLocation?.startTag || attribute(section, 'data-sable-layout') !== undefined) continue
    addAttribute(section, 'data-sable-layout', id)
    if (attribute(grid, 'data-sable-grid') === undefined) addAttribute(grid, 'data-sable-grid', '')
    usedLayouts.add(id)
  }

  for (const node of markedLayouts) {
    const id = attribute(node, 'data-sable-layout') ?? primary
    usedLayouts.add(id)
    if (!plan.allowArt || !layouts[id].art) continue
    const grid = node.childNodes.find(child => attribute(child, 'class') === 'sable-kit-hero-grid') || node
    const children = grid.childNodes.filter(child => child.sourceCodeLocation?.endTag)
    const copy = children.find(child => attribute(child, 'data-sable-copy') !== undefined)
      || children.find(containsHeading)
    const art = children.find(child => attribute(child, 'data-sable-art') !== undefined)
      || children.find(child => child !== copy && /(?:^|[\s_-])(?:art|visual|graphic|media)(?:[\s_-]|$)/i.test(attribute(child, 'class') || ''))
    if (copy && attribute(copy, 'data-sable-copy') === undefined) addAttribute(copy, 'data-sable-copy', '')
    if (!art) {
      if (plan.useBuiltInArt && copy && children.length === 1 && grid.sourceCodeLocation.endTag) {
        const offset = grid.sourceCodeLocation.endTag.startOffset
        const animated = plan.effects.includes('orbit')
        queue(offset, offset, `<div data-sable-art${animated ? ' data-sable-effect="orbit"' : ''}>${layouts[id].art}</div>`)
        if (animated) usedEffects.add('orbit')
      }
      continue
    }
    if (attribute(art, 'data-sable-art') === undefined) addAttribute(art, 'data-sable-art', '')
    const contents = art.childNodes.filter(child => attribute(child, 'data-sable-kit-art') === undefined)
    const existingSvg = contents.find(child => child.tagName === 'svg' && child.sourceCodeLocation)
    if (plan.useBuiltInArt && existingSvg) {
      const { startOffset, endOffset } = existingSvg.sourceCodeLocation
      queue(startOffset, endOffset, layouts[id].art)
    } else if (isEmpty({ childNodes: contents })) {
      const offset = art.sourceCodeLocation.endTag.startOffset
      queue(offset, offset, layouts[id].art)
    } else {
      continue
    }
    if (plan.effects.includes('orbit')) effectHooks.set(art, new Set(['orbit']))
  }

  for (const node of content) {
    const keys = words(attribute(node, 'data-sable-effect')).filter(key => plan.effects.includes(key))
    if (keys.length) effectHooks.set(node, new Set([...(effectHooks.get(node) || []), ...keys]))
  }

  const addDefault = (key, targets) => {
    if (!plan.effects.includes(key) || [...effectHooks.values()].some(keys => keys.has(key))) return
    for (const node of targets) {
      if (!node) continue
      const keys = effectHooks.get(node) || new Set()
      keys.add(key)
      effectHooks.set(node, keys)
    }
  }

  const mainHero = markedHero || hero
  const cards = content.filter(node => node.tagName === 'article' || (['a', 'div', 'li'].includes(node.tagName)
    && /(?:^|\s)(?:card|[\w-]+-card)(?:\s|$)/i.test(attribute(node, 'class') || ''))).slice(0, 12)
  const sections = content.filter(node => node.tagName === 'section'
    && node !== mainHero && !node.childNodes?.some(child => child.tagName === 'h1')).slice(0, 6)
  addDefault('grid', [mainHero])
  addDefault('spotlight', [mainHero || cards[0]])
  addDefault('lift', cards)
  addDefault('reveal', sections.length ? sections : cards)

  for (const [node, keys] of effectHooks) {
    addAttribute(node, 'data-sable-effect', plan.effects.filter(key => keys.has(key)).join(' '))
    for (const key of keys) usedEffects.add(key)
  }

  const layoutKeys = plan.layouts.filter(key => usedLayouts.has(key))
  const effectKeys = plan.effects.filter(key => usedEffects.has(key))
  const css = [
    ...layoutKeys.map(key => layouts[key].css),
    ...effectKeys.map(key => effects[key].css)
  ].join('\n')
  const script = effectScript(effectKeys)
  if (css) {
    const offset = head?.sourceCodeLocation?.endTag?.startOffset ?? body.sourceCodeLocation?.startTag?.startOffset
    if (offset !== undefined) {
      queue(offset, offset, `\n<style data-sable-kit data-layouts="${layoutKeys.join(' ')}" data-effects="${effectKeys.join(' ')}" data-art="${plan.allowArt ? 'on' : 'off'}">\n${css}\n</style>\n`)
    }
  }
  if (script) {
    const offset = body.sourceCodeLocation?.endTag?.startOffset ?? html.toLowerCase().lastIndexOf('</html>')
    if (offset >= 0) queue(offset, offset, `\n<script data-sable-kit>\n${script}\n</script>\n`)
  }

  for (const { start, end, text } of edits.sort((a, b) => b.start - a.start || b.end - a.end)) {
    html = html.slice(0, start) + text + html.slice(end)
  }
  return {
    html,
    used: [...layoutKeys.map(key => layouts[key].name), ...effectKeys.map(key => effects[key].name)]
  }
}
