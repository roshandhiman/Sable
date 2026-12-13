const commonWords = new Set('make change update edit add remove from with into this that your have like proper page site website game'.split(' '))
const structure = /<title\b|<canvas\b|<main\b|<style\b|<script\b|function\s+|=>\s*\{|addEventListener\(|requestAnimationFrame\(/gi
const gameplay = /(?:camera|render|draw|canvas|track|road|race|player|viewport|perspective|physics|steer|hud|lap|speed)/gi

export function selectEditContext(html, prompt, budget) {
  if (html.length <= budget) return html
  const words = [...new Set(prompt.toLowerCase().match(/[a-z0-9]{3,}/g) || [])]
    .filter(word => !commonWords.has(word))
  const gameplayEdit = /\b(?:first[ -]person|driv\w*|camera|racing|2d|3d|render\w*)\b/i.test(prompt)
  const protectedBlocks = /<(style|script)\b[^>]*\bdata-sable-kit\b[^>]*>[\s\S]*?<\/\1\s*>/gi
  const source = html.replace(protectedBlocks, block => block.replace(/[^\n]/g, ''))
  const ranges = []
  for (let start = 0; start < source.length;) {
    const near = source.lastIndexOf('\n', start + 1350)
    const end = near >= start + 600 ? near + 1 : Math.min(start + 1350, source.length)
    const text = source.slice(start, end)
    if (text.trim()) {
      const lower = text.toLowerCase()
      const hits = words.filter(word => lower.includes(word)).length
      const shape = Math.min(4, [...text.matchAll(structure)].length)
      const domain = gameplayEdit ? Math.min(12, [...text.matchAll(gameplay)].length) : 0
      ranges.push({ start, end, score: hits * 10 + shape + domain + (start === 0 || end === source.length ? 5 : 0) })
    }
    start = end
  }

  const selected = []
  let remaining = budget
  for (const range of ranges.sort((a, b) => b.score - a.score || a.start - b.start)) {
    const cost = range.end - range.start + 24
    if (cost > remaining) continue
    selected.push(range)
    remaining -= cost
  }

  const slices = []
  for (const range of selected.sort((a, b) => a.start - b.start)) {
    const last = slices.at(-1)
    if (last?.end === range.start) last.end = range.end
    else slices.push(range)
  }
  return slices.map(({ start, end }) => source.slice(start, end)).join('\n\n--- SOURCE OMITTED ---\n\n')
}
