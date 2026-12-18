import { addLoadingScreen, escapeHtml, readLoadingRequest } from './loading-screen.js'

const study = /\b(?:of\s+)?(?:cse|computer science(?: and engineering)?)\s+([1-4](?:st|nd|rd|th))\s+year(?:\s+(?:at|from|of))?(?:\s+([\p{L}][\p{L} .&'-]{0,70}?\b(?:university|college)))?/iu
const internship = /\b(?:looking|lookign|seeking)\s+for\s+(?:internships?|intenrships?|interships?)\b/i
const namedPortfolio = /\bportfolio(?:\s+(?:website|site))?\s+for\s+(?:the\s+)?([\p{L}][\p{L}'’-]*(?:\s+[\p{L}][\p{L}'’-]*){1,3})(?=\s*[,;.]?\s*$|\s+(?:of|studying|looking|lookign|seeking|with)\b)/iu

function titleCase(value) {
  return value.replace(/\p{L}+/gu, word =>
    word === 'abc' ? 'ABC' : word === word.toLowerCase() ? word[0].toUpperCase() + word.slice(1) : word
  )
}

export function readPortfolioDetails(prompt) {
  const normalized = prompt
    .replace(/\bportoflio\b/gi, 'portfolio')
    .replace(/\bchitkarau\s+niveristy\b/gi, 'Chitkara University')
    .replace(/\buniveristy\b/gi, 'University')

  const { loader, remaining: request } = readLoadingRequest(normalized)
  const education = request.match(study)
  const seeking = request.match(internship)
  const match = request.match(namedPortfolio)
  const name = match?.[1].trim()

  // A profession-only request still uses the regular template matcher.
  if (!name || /^(?:a|an)\s/i.test(name) || /\b(?:developer|engineer|programmer|photographer|designer)\b/i.test(name)) return null

  const remaining = request
    .replace(match[0], 'developer portfolio')
    .replace(education?.[0] || '', '')
    .replace(seeking?.[0] || '', '')
  const school = education?.[2] && titleCase(education[2])
  return { name: titleCase(name), year: education?.[1], school, seeking: Boolean(seeking), loader, remaining }
}

export function personalizePortfolio(html, details) {
  const name = escapeHtml(details.name)
  const role = details.year ? details.year + '-year Computer Science and Engineering student' : 'Portfolio'
  const intro = [
    'I’m ' + details.name + '.',
    details.year && 'I’m a ' + role + (details.school ? ' at ' + details.school : '') + '.',
    details.seeking && 'I’m looking for internship opportunities.'
  ].filter(Boolean).join(' ')
  const about = details.year
    ? role[0].toUpperCase() + role.slice(1) + (details.school ? ' at ' + details.school : '') + '.'
    : 'Explore the sample projects to see this portfolio’s layout.'
  const page = html
    .replaceAll('Mira Chen', () => name)
    .replace('About Mira</h2>', () => 'About ' + name + '</h2>')
    .replace('<p class="role">Software developer</p>', () => '<p class="role">' + escapeHtml(role) + '</p>')
    .replace('I’m Mira. I build tools for people navigating cities, maintaining systems, and shipping better interfaces.', () => escapeHtml(intro))
    .replace('I work across the interface and the systems that support it. My strongest projects start with a clear task and focus on how the software behaves for the people using it.', () => escapeHtml(about))
    .replace('Selected work</h2>', 'Sample projects</h2>')
    .replace(/(<meta name="description" content=")[^"]+(")/, (_, start, end) => start + escapeHtml(intro) + end)

  return details.loader ? addLoadingScreen(page, details.name) : page
}
