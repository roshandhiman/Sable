const docs = 'https://developer.mozilla.org/en-US/docs'
const content = 'https://raw.githubusercontent.com/mdn/content/main/files/en-us'

const generalReferences = [
  {
    title: 'Responsive layout',
    path: '/Learn_web_development/Core/CSS_layout/Responsive_Design',
    topics: /\b(layout|grid|mobile|responsive|shop|catalog|dashboard|website|site)\b/i,
    guidance: 'Use fluid widths and a content-based breakpoint for grids and navigation.'
  },
  {
    title: 'Hash navigation',
    path: '/Web/API/Window/hashchange_event',
    topics: /\b(page|pages|navigation|routes|multi-page|shop|catalog|dashboard|site)\b/i,
    guidance: 'Render the initial route from the URL fragment and update the view on hashchange.'
  }
]

const featureReferences = [
  {
    title: 'Form validation',
    path: '/Learn_web_development/Extensions/Forms/Form_validation',
    topics: /\b(form|contact|booking|checkout|login|sign-in|signup|registration|email)\b/i,
    guidance: 'Use native input constraints and place specific feedback next to invalid fields.'
  },
  {
    title: 'Web Storage',
    path: '/Web/API/Web_Storage_API/Using_the_Web_Storage_API',
    topics: /\b(cart|checkout|admin|login|saved|inventory|persist|storage|preferences)\b/i,
    guidance: 'Keep state usable in memory and guard optional browser storage access.'
  },
  {
    title: 'Reduced motion',
    path: '/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion',
    topics: /\b(animation|motion|animated|transitions|carousel|scroller|parallax)\b/i,
    guidance: 'Respect prefers-reduced-motion and keep the same controls usable without motion.'
  }
]

async function readReference(reference, signal) {
  const url = docs + reference.path
  let excerpt = ''
  try {
    const response = await fetch(content + reference.path.toLowerCase() + '/index.md', {
      redirect: 'error',
      signal
    })
    if (response.ok) {
      excerpt = (await response.text())
        .replace(/^---[\s\S]*?\n---\s*/, '')
        .replace(/^\{\{.*\}\}\s*$/gm, '')
        .trim()
        .slice(0, 700)
    }
  } catch {
    excerpt = ''
  }
  return { title: reference.title, url, guidance: reference.guidance, excerpt }
}

export async function researchWebsite(prompt, designing, signal) {
  const matched = [...featureReferences, ...generalReferences].filter(reference => reference.topics.test(prompt))
  const defaults = designing ? generalReferences : generalReferences.slice(0, 1)
  const selected = [...new Set([...matched, ...defaults])].slice(0, designing ? 3 : 2)
  const timeout = AbortSignal.timeout(4500)
  const researchSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  const findings = await Promise.all(selected.map(reference => readReference(reference, researchSignal)))
  const online = findings.filter(finding => finding.excerpt).length
  return {
    detail: online
      ? `Read ${online} MDN ${online === 1 ? 'reference' : 'references'}${online < findings.length ? ' and used saved guidance for the rest' : ''}.`
      : 'Used saved web development guidance.',
    sources: findings.map(({ title, url }) => ({ title, url })),
    context: findings.map(({ title, guidance, excerpt }) =>
      `${title}: ${guidance}${excerpt ? `\nReference excerpt: ${excerpt}` : ''}`
    ).join('\n\n')
  }
}

export function writeBuildReport(design, editing, checkedStyles) {
  if (editing) return 'Updated the current website. Checked new internal links and changed inline scripts.'
  const name = design?.brandName || 'Your website'
  const checks = 'Checked document structure, internal links, and inline JavaScript syntax.'
  return `${name} is ready to preview. ${checks}${checkedStyles ? ' Applied layout refinements.' : ''}`
}
