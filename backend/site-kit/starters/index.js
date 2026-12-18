import { readFile } from 'node:fs/promises'
import { loadShowcase } from '../.showcase/catalog.js'
import { personalizeEvent, readEventDetails } from './event-details.js'
import { personalizePortfolio, readPortfolioDetails } from './portfolio-details.js'

const entries = JSON.parse(await readFile(new URL('./manifest.json', import.meta.url), 'utf8'))

const variants = {
  'developer-portfolio': /\b(?:(?:(?:front[- ]end|full[- ]stack|web|software)\s+)?(?:developer|software engineer|programmer)(?:'s)?\s+portfolio|portfolio(?:\s+(?:website|site))?\s+for\s+(?:(?:a|an)\s+)?(?:(?:front[- ]end|full[- ]stack|web|software)\s+)?(?:developer|software engineer|programmer))\b/g,
  gym: /\b(?:gym|fitness(?:\s+(?:club|studio|center|centre))?|strength club|workout studio)\b/g,
  cafe: /\b(?:cafe|kaife|coffee\s*(?:shop|house|bar)|espresso bar)\b/g,
  clothing: /\b(?:clothing|clothes|apparel|fashion|garments|kapde)(?:\s+(?:shop|shopping|store|storefront|brand|ki))?\b/g,
  'college-event': /\b(?:(?:college|campus|school|university|student)\s+(?:fest(?:ival)?|event|hackathon)|(?:tech|cultural)\s+fest(?:ival)?|hackathon(?:\s+(?:event|registration))?|event\s+(?:registration|landing|website|page))\b/g,
  'campus-rides': /\b(?:pool\s*up|car\s*pool(?:ing)?|(?:(?:campus|college)\s+)?ride[\s-]*(?:sharing|share|board)|(?:campus|college)\s+rides?|shared\s+rides?)\b/g,
  'pixel-racer': /\b(?:(?:(?:original|retro|arcade|3d|3-d|pixel(?:ated)?|car)\s+)*(?:racing|driving)\s+game|(?:retro\s+|pixel\s+|arcade\s+)?racer|(?:3d|3-d|pixel(?:ated)?)\s+(?:arcade\s+)?game)\b/g
}

const files = {
  'developer-portfolio': new URL('./developer-portfolio/index.html', import.meta.url),
  gym: new URL('./gym/index.html', import.meta.url),
  cafe: new URL('./cafe/index.html', import.meta.url),
  clothing: new URL('./clothing/index.html', import.meta.url),
  'college-event': new URL('./college-event/index.html', import.meta.url),
  'campus-rides': new URL('./campus-rides/index.html', import.meta.url),
  'pixel-racer': new URL('./pixel-racer/index.html', import.meta.url)
}

const siteIntent = /\b(?:website|web site|webpage|web page|site|landing page|storefront|online store|game|simulator)\b/
const simpleWords = /^(?:a|an|and|for|on|the|me|my|i|want|need|to|make|made|create|build|generate|genrate|design|please|can|you|online|new|responsive|modern|good|great|beautiful|clean|polished|professional|working|original|retro|pixel|3d|best|proper|website|web|site|page|webpage|storefront|store|shop|shopping|ecommerce|using|use|in|with|vanilla|html|html5|css|css3|js|javascript|one|single|file|ki|ka|ke|liye|banado|banao|bana|do|chahiye)$/
const documents = new Map()

export async function loadStarter(prompt) {
  const showcase = await loadShowcase(prompt)
  if (showcase) return showcase
  const request = String(prompt || '')
  const normalize = value => value.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '').replace(/\be[- ]commerce\b/g, 'ecommerce')
  const text = normalize(request)
  if (/\b(?:from scratch|(?:do not|don't|without) (?:use |using )?(?:a |an |any |the )?(?:starter|template))\b/.test(text)) return null
  const event = readEventDetails(request)
  const portfolio = readPortfolioDetails(request)
  const matches = entries.filter(entry =>
    text.match(variants[entry.id]) || (entry.id === 'college-event' && event) || (entry.id === 'developer-portfolio' && portfolio)
  )
  if (matches.length !== 1) return null

  const entry = matches[0]
  const details = entry.id === 'college-event' ? event : entry.id === 'developer-portfolio' ? portfolio : null
  const intent = details ? normalize(details.remaining) : text
  const otherWords = intent.replace(variants[entry.id], ' ').match(/[\p{Letter}\p{Number}]+/gu) || []
  const standard = otherWords.every(word => simpleWords.test(word))
  if (!standard && !siteIntent.test(text)) return null

  const cache = process.env.NODE_ENV === 'production'
  let reading = cache && documents.get(entry.id)
  if (!reading) {
    reading = readFile(files[entry.id], 'utf8')
    if (cache) {
      reading = reading.catch(error => {
        documents.delete(entry.id)
        throw error
      })
      documents.set(entry.id, reading)
    }
  }

  const source = await reading
  const hackathon = /\bhackathon\b/.test(intent)
  let html = source
  if (details) {
    html = entry.id === 'college-event'
      ? personalizeEvent(source, details, hackathon)
      : personalizePortfolio(source, details)
  }
  const design = {
    brandName: details?.name || entry.title,
    aesthetic: entry.aesthetic,
    thoughtSummary: details && entry.id === 'college-event' ? 'Campus event layout with the supplied schedule and on-device registration.' : entry.summary,
    palette: entry.palette,
    fonts: entry.fonts,
    systemFonts: true
  }
  return { html, design, standard, title: entry.title }
}
