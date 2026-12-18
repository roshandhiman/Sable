export const motionRequest = /\b(?:animat\w*|motions?|framer|parallax|transitions?|stagger\w*|micro[- ]?interactions?|scroll reveal|scroll effects?|hover effects?|spring|keyframes?)\b/i
export const noMotion = /\b(?:no|without|disable|remove|avoid|skip)\s+(?:all\s+|any\s+)?(?:animations?|motion|animated effects?|effects?|transitions?)\b|\bstatic (?:site|page|design)\b/i

const brutalist = /\b(?:neo[ -]?)?brutalis(?:m|t|tic)\b/i
const excludeBrutalism = /\b(?:no|not|without|avoid|remove|skip)\s+(?:a\s+)?(?:neo[ -]?)?brutalis(?:m|t|tic)\b/i

export function wantsBrutalism(prompt) {
  return brutalist.test(prompt) && !excludeBrutalism.test(prompt)
}

function visualGuidance(stage, prompt, compact) {
  const rules = []
  if (stage === 'build') {
    rules.push('Lead with the actual subject and one useful action. Show the product, menu, work or playable surface immediately. Use specific copy and one memorable graphic idea. Skip generic hero badges, filler statistics and repeated feature cards.')
    if (compact) rules.push('Use a shared CSS palette and spacing scale. Pair a fluid clamp() headline with readable body text. Stack columns at phone width. Keep the main action visible at 360px. Finish the interaction and closing tags before spending tokens on extra sections.')
  }
  if (wantsBrutalism(prompt)) {
    rules.push('For the requested brutalist style, use an asymmetric poster grid, oversized heavy type against small precise captions, flat high-contrast colors, square corners, 2–3px ink rules and hard offset shadows. Give one element dominant scale. Avoid glass blur, soft gradients and pill-shaped panels. Follow the requested palette and scope.')
  }
  if (noMotion.test(prompt)) {
    rules.push('Respect the motion restrictions. Keep content visible immediately and give controls clear static feedback.')
  } else if (motionRequest.test(prompt) && stage !== 'review') {
    rules.push('Choose a signature motion tied to the subject, such as a product sliding into view or a poster title revealing line by line. Use brief transform/opacity keyframes (400–650ms), stagger related details by 60ms, and give actions crisp press feedback. Reuse supplied effects where available.')
  }
  return rules
}

const skills = [
  {
    name: 'Ponytail',
    stages: ['plan', 'build', 'edit', 'review'],
    rule: 'Choose the smallest implementation that completes the brief. Reuse existing markup, utilities, and browser APIs. Preserve validation, accessibility, and error handling.'
  },
  {
    name: 'UI UX Pro Max',
    stages: ['plan', 'build', 'edit', 'review'],
    rule: 'Design around the primary user action. Use a clear type and spacing hierarchy, a consistent palette, readable contrast, and purposeful layouts at mobile and desktop sizes.'
  },
  {
    name: 'Superpowers Brainstorming',
    stages: ['plan'],
    rule: 'Identify the user goal, required views, and the shortest complete workflow before choosing visuals. Carry those decisions into the requested design brief without adding speculative features.'
  },
  {
    name: 'Motion',
    stages: ['plan', 'build', 'edit', 'review'],
    matches: (prompt) => motionRequest.test(prompt) && !noMotion.test(prompt),
    rule: 'Animate for feedback or orientation. Keep content visible by default and enable motion inside @media (prefers-reduced-motion: no-preference). Use CSS or native browser APIs for single-file output.'
  },
  {
    name: 'Vercel Web Design Guidelines',
    stages: ['build', 'edit', 'review'],
    rule: 'Use semantic controls, visible focus, meaningful labels, and responsive layouts. Check that interactions stay usable with a keyboard and at narrow widths.'
  },
  {
    name: 'Superpowers Verification Before Completion',
    stages: ['build', 'edit', 'review'],
    rule: 'Check the requested workflow against the actual markup and handlers. For CSS-only review, check selectors and preserve state and navigation. Report verification only for checks actually performed.'
  }
]

export function withAgentSkills(instructions, stage, prompt, { compact = false } = {}) {
  const selected = skills.filter(({ name, stages, matches }) =>
    stages.includes(stage) &&
    (!matches || matches(prompt)) &&
    (!compact || !['UI UX Pro Max', 'Vercel Web Design Guidelines'].includes(name))
  )

  return [instructions, ...visualGuidance(stage, prompt, compact), 'Skill guidance for this stage:', ...selected.map(({ name, rule }) => '- ' + name + ': ' + rule)].join('\n')
}
