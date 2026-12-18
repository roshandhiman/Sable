import { readFile } from 'node:fs/promises'

const entries = [
  {
    id: 'avinya',
    file: new URL('./collection/avinya/index.html', import.meta.url),
    fullBrief: new URL('./prompts/avinya.txt', import.meta.url),
    title: 'AVINYA 5.0',
    prompt: 'Build the AVINYA 5.0 showcase website with event details, venue, eligibility, and prizes.',
    summary: 'Showcase hours, venue, eligibility, and prizes from the event notice.',
    aesthetic: 'Black, crimson, and silver event poster',
    colors: ['#FF4E58', '#F4EEF0', '#CDBDC3', '#1B1419', '#100D10', '#51343B'],
    font: 'Georgia'
  },
  {
    id: 'pixel-run',
    file: new URL('./collection/pixel-run/index.html', import.meta.url),
    fullBrief: new URL('./prompts/pixel-run.txt', import.meta.url),
    title: 'Super Pixel Run',
    prompt: 'Build Super Pixel Run with three stages, WASD, arrows, Space and background music.',
    aliases: ['create mario game', 'make a mario game', 'build a mario game', 'create a mario game', 'Super Pixel Run'],
    summary: 'Jump across three worlds, collect coins and reach the flag.',
    aesthetic: 'Sunlit pixel arcade',
    colors: ['#E52521', '#FBD000', '#43B047', '#FFFFFF', '#93C5FD', '#020617'],
    font: 'Bricolage Grotesque'
  },
  {
    id: 'platformer',
    file: new URL('./collection/platformer/index.html', import.meta.url),
    fullBrief: new URL('./prompts/platformer.txt', import.meta.url),
    title: 'Moonseed Run',
    prompt: 'Create Moonseed Run, an original pixel platformer with keyboard controls and background music.',
    summary: 'Collect five seeds across moon terraces and activate the beacon.',
    aesthetic: 'Pixel-art moon terraces',
    colors: ['#F9C778', '#84D3AE', '#F8AD8B', '#1C2944', '#10172A', '#5877A0'],
    font: 'Menlo'
  },
  {
    id: 'rps',
    file: new URL('./collection/rps/index.html', import.meta.url),
    fullBrief: new URL('./prompts/rps.txt', import.meta.url),
    title: 'Triad Arcade',
    prompt: 'Build Triad Arcade, a pixel rock paper scissors game with scoring and music.',
    summary: 'First-to-five rock paper scissors with pixel sprites and original music.',
    aesthetic: 'Violet arcade cabinet',
    colors: ['#8DFFD0', '#FFF2DB', '#FFA8BD', '#272147', '#16132C', '#7A6FC1'],
    font: 'Menlo'
  },
  {
    id: 'dev-day',
    file: new URL('./collection/dev-day/index.html', import.meta.url),
    fullBrief: new URL('./prompts/dev-day.txt', import.meta.url),
    title: 'Developer Day',
    prompt: 'Design a Google Developer Day event concept with a saveable single page agenda.',
    summary: 'A developer event concept with a sample schedule and session planner.',
    aesthetic: 'Bright editorial agenda',
    colors: ['#2859C5', '#F7CC48', '#70B797', '#FFFFFF', '#F5F7FF', '#CDD7ED'],
    font: 'Arial'
  },
  {
    id: 'wedding',
    file: new URL('./collection/wedding/index.html', import.meta.url),
    fullBrief: new URL('./prompts/wedding.txt', import.meta.url),
    title: 'Mira & Dev',
    prompt: 'Create a mobile wedding invitation for Mira and Dev with music and RSVP.',
    summary: 'A mobile-first invitation with original music and a device-local RSVP.',
    aesthetic: 'Pastel brutalist invitation',
    colors: ['#FFB8D1', '#F5D6F6', '#6A4C62', '#FFF8ED', '#FFF0DA', '#261B29'],
    font: 'Georgia'
  },
  {
    id: 'nightshift',
    file: new URL('./collection/nightshift/index.html', import.meta.url),
    fullBrief: new URL('./prompts/nightshift.txt', import.meta.url),
    title: 'Nightshift',
    prompt: 'Create a dark Nightshift clothing store with product filters, sizes, and shopping bag.',
    summary: 'A dark clothing catalog with search, sizes, a bag, and demo checkout.',
    aesthetic: 'Dark utility apparel',
    colors: ['#DCF692', '#EEF0E7', '#B6C4BA', '#202523', '#141617', '#596760'],
    font: 'Arial'
  },
  {
    id: 'lost-found',
    file: new URL('./collection/lost-found/index.html', import.meta.url),
    fullBrief: new URL('./prompts/lost-found.txt', import.meta.url),
    title: 'Found It',
    prompt: 'Build Found It, a campus lost and found website with searchable item reports.',
    summary: 'Browse, post, and resolve campus item reports with device-local storage.',
    aesthetic: 'Civic noticeboard',
    colors: ['#C7ED86', '#162820', '#496250', '#FBFDF7', '#E9EEF2', '#AAC0AD'],
    font: 'Arial'
  }
]

function normalizePrompt(prompt) {
  return String(prompt || '').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') || ''
}

const promptAliases = await Promise.all(entries.map(async entry => {
  const brief = await readFile(entry.fullBrief, 'utf8')
  return [entry.prompt, brief, ...(entry.aliases || [])].map(prompt => [normalizePrompt(prompt), entry])
}))
const byPrompt = new Map(promptAliases.flat())
const byId = new Map(entries.map(entry => [entry.id, entry]))

export function showcaseFile(id) {
  return byId.get(id)?.file || null
}

export async function loadShowcase(prompt) {
  const entry = byPrompt.get(normalizePrompt(prompt))
  if (!entry) return null
  const [primary, secondary, tertiary, surface, background, outline] = entry.colors
  return {
    html: await readFile(entry.file, 'utf8'),
    title: entry.title,
    standard: true,
    design: {
      brandName: entry.title,
      aesthetic: entry.aesthetic,
      thoughtSummary: entry.summary,
      palette: {
        primary, secondary, tertiary, surface, background, outline,
        success: '#32A66A', error: '#C8464D', canvasDark: '#171720'
      },
      fonts: {
        display: { name: entry.font, weight: 700 },
        body: { name: 'Arial', weight: 400 },
        code: { name: 'Menlo', weight: 400 }
      },
      systemFonts: true
    }
  }
}
