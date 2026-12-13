export const effects = {
  reveal: {
    name: 'Scroll reveal',
    usage: 'Mark secondary sections and cards. Keep above-the-fold content immediately visible.',
    css: `
[data-sable-effect~="reveal"].sable-kit-revealed {
  animation: sable-kit-reveal .55s cubic-bezier(.2,.7,.2,1) calc(var(--sable-reveal-step, 0) * 45ms) both;
}
@keyframes sable-kit-reveal { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  [data-sable-effect~="reveal"].sable-kit-revealed { animation: none; }
}
`,
    script: `
const revealNodes = document.querySelectorAll('[data-sable-effect~="reveal"]');
if ('IntersectionObserver' in window && revealNodes.length) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!entry.target.contains(document.activeElement)) entry.target.classList.add('sable-kit-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  revealNodes.forEach((node, index) => {
    node.style.setProperty('--sable-reveal-step', String(index % 4));
    observer.observe(node);
  });
}
`
  },
  grid: {
    name: 'Animated grid',
    usage: 'Use as a restrained hero background. Keep it away from text-heavy panels.',
    css: `
[data-sable-effect~="grid"] { position: relative; isolation: isolate; }
[data-sable-effect~="grid"]::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  border-radius: inherit;
  color: var(--sable-accent, currentColor);
  background:
    radial-gradient(ellipse at 70% 30%, color-mix(in srgb, currentColor 16%, transparent), transparent 63%),
    linear-gradient(color-mix(in srgb, currentColor 9%, transparent) 1px, transparent 1px) 0 0 / 32px 32px,
    linear-gradient(90deg, color-mix(in srgb, currentColor 9%, transparent) 1px, transparent 1px) 0 0 / 32px 32px;
  mask-image: linear-gradient(120deg, transparent, #000 55%, transparent);
  animation: sable-kit-grid 15s ease-in-out infinite alternate;
}
@keyframes sable-kit-grid { to { background-position: 7% 5%, 16px 16px, 16px 16px; } }
@media (prefers-reduced-motion: reduce) { [data-sable-effect~="grid"]::before { animation: none; } }
`
  },
  spotlight: {
    name: 'Cursor spotlight',
    usage: 'Mark a hero or a small group of cards. The pointer stays visible and touch controls are unaffected.',
    css: `
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  [data-sable-effect~="spotlight"] { position: relative; isolation: isolate; }
  [data-sable-effect~="spotlight"]::after {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: radial-gradient(circle 11rem at var(--sable-pointer-x, 50%) var(--sable-pointer-y, 50%),
      color-mix(in srgb, var(--sable-accent, currentColor) 22%, transparent), transparent 72%);
    opacity: 0;
    transition: opacity .2s ease;
  }
  [data-sable-effect~="spotlight"]:hover::after { opacity: 1; }
}
`,
    script: `
const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('[data-sable-effect~="spotlight"]').forEach(node => {
  let frame = 0;
  node.addEventListener('pointermove', event => {
    if (!pointer.matches || motion.matches || event.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = node.getBoundingClientRect();
      node.style.setProperty('--sable-pointer-x', (event.clientX - bounds.left) + 'px');
      node.style.setProperty('--sable-pointer-y', (event.clientY - bounds.top) + 'px');
    });
  }, { passive: true });
});
`
  },
  orbit: {
    name: 'SVG orbit',
    usage: 'Use on the hero art slot. The built-in art provides a rotating dashed path. For custom SVG, assign the sable-kit-orbit class to a dashed ring inside the marked art slot.',
    css: `
@media (prefers-reduced-motion: no-preference) {
  [data-sable-effect~="orbit"] .sable-kit-orbit {
    transform-box: view-box;
    transform-origin: center;
    animation: sable-kit-orbit 24s linear infinite;
  }
}
@keyframes sable-kit-orbit { to { transform: rotate(360deg); } }
`
  },
  lift: {
    name: 'Interactive cards',
    usage: 'Mark product and feature cards. Keep their existing keyboard focus and avoid placing it on form wrappers.',
    css: `
[data-sable-effect~="lift"] {
  border: 1px solid color-mix(in srgb, currentColor 15%, transparent);
  border-radius: var(--sable-card-radius, 1rem);
  background: var(--sable-card-bg, color-mix(in srgb, currentColor 4%, transparent));
  transition: translate .22s ease, border-color .22s ease, box-shadow .22s ease;
}
[data-sable-effect~="lift"]:focus-within { border-color: var(--sable-accent, currentColor); }
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  [data-sable-effect~="lift"]:hover {
    translate: 0 -4px;
    border-color: color-mix(in srgb, var(--sable-accent, currentColor) 48%, transparent);
    box-shadow: 0 14px 36px color-mix(in srgb, #000 15%, transparent);
  }
}
@media (prefers-reduced-motion: reduce) { [data-sable-effect~="lift"] { transition: none; } }
`
  }
}

export function effectScript(keys) {
  const routines = keys.map(key => effects[key].script).filter(Boolean)
  if (!routines.length) return ''
  return `(() => {
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
if (motion.matches) return;
${routines.join('')}
})();`
}
