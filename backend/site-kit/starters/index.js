import { readFile } from 'node:fs/promises'

const entries = JSON.parse(await readFile(new URL('./manifest.json', import.meta.url), 'utf8'))

const variants = {
  gym: /\b(?:gym|fitness(?:\s+(?:club|studio|center|centre))?|strength club|workout studio)\b/g,
  cafe: /\b(?:cafe|kaife|coffee\s*(?:shop|house|bar)|espresso bar)\b/g,
  clothing: /\b(?:clothing|clothes|apparel|fashion|garments|kapde)(?:\s+(?:shop|shopping|store|storefront|brand|ki))?\b/g
}

const files = {
  gym: new URL('./gym/index.html', import.meta.url),
  cafe: new URL('./cafe/index.html', import.meta.url),
  clothing: new URL('./clothing/index.html', import.meta.url)
}

const siteIntent = /\b(?:website|web site|webpage|web page|site|landing page|storefront|online store)\b/
const simpleWords = /^(?:a|an|and|for|the|me|my|i|want|need|to|make|made|create|build|generate|design|please|can|you|online|new|responsive|modern|good|great|beautiful|clean|polished|professional|working|best|proper|website|web|site|page|webpage|storefront|store|shop|shopping|ecommerce|using|use|in|with|vanilla|html|html5|css|css3|js|javascript|one|single|file|ki|ka|ke|liye|banado|banao|bana|do|chahiye)$/
const documents = new Map()

export async function loadStarter(prompt) {
  const text = String(prompt || '').toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '').replace(/\be[- ]commerce\b/g, 'ecommerce')
  const matches = entries.filter(entry => [...text.matchAll(variants[entry.id])].length)
  if (matches.length !== 1) return null

  const entry = matches[0]
  const otherWords = text.replace(variants[entry.id], ' ').match(/[\p{Letter}\p{Number}]+/gu) || []
  const standard = otherWords.every(word => simpleWords.test(word))
  if (!standard && !siteIntent.test(text)) return null

  if (!documents.has(entry.id)) {
    const reading = readFile(files[entry.id], 'utf8').catch(error => {
      documents.delete(entry.id)
      throw error
    })
    documents.set(entry.id, reading)
  }

  const html = await documents.get(entry.id)
  const design = {
    brandName: entry.title,
    aesthetic: entry.aesthetic,
    thoughtSummary: entry.summary,
    palette: entry.palette,
    fonts: entry.fonts,
    systemFonts: true
  }
  return { html, design, standard }
}
