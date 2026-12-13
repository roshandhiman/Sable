const motionRequest = /\b(?:animat\w*|motions?|framer|parallax|transitions?|stagger\w*|micro[- ]?interactions?|scroll reveal|scroll effects?|hover effects?|spring|keyframes?)\b/i
const reducedMotionOnly = /\b(?:no|without|disable|remove|avoid)\s+(?:all\s+)?(?:animations?|motion|transitions?)\b/i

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
    matches: (prompt) => motionRequest.test(prompt) && !reducedMotionOnly.test(prompt),
    rule: 'Animate for feedback or orientation. Prefer short transform and opacity transitions and honor prefers-reduced-motion. Use CSS or native browser APIs for single-file output.'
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

  return [instructions, 'Skill guidance for this stage:', ...selected.map(({ name, rule }) => '- ' + name + ': ' + rule)].join('\n')
}
