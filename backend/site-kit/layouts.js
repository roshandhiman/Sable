const trainingVisual = `<svg data-sable-kit-art viewBox="0 0 480 440" aria-hidden="true" focusable="false">
  <path d="M24 220h432M240 26v388M77 57l326 326M403 57L77 383" stroke="currentColor" stroke-opacity=".12" fill="none"/>
  <circle cx="240" cy="220" r="168" fill="none" stroke="currentColor" stroke-opacity=".2"/>
  <circle class="sable-kit-orbit" cx="240" cy="220" r="146" fill="none" stroke="currentColor" stroke-opacity=".68" stroke-dasharray="15 10 2 10"/>
  <circle cx="240" cy="220" r="118" fill="none" stroke="currentColor" stroke-opacity=".22"/>
  <path d="M38 230h93l29-55 43 110 37-138 36 101 24-46 25 28h117" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="240" cy="147" r="7" fill="currentColor"/>
  <circle cx="240" cy="52" r="5" fill="currentColor"/>
</svg>`

const editorialVisual = `<svg data-sable-kit-art viewBox="0 0 460 460" aria-hidden="true" focusable="false">
  <path d="M230 35a195 195 0 1 1 0 390 195 195 0 0 1 0-390Z" fill="none" stroke="currentColor" stroke-opacity=".25"/>
  <g fill="none" stroke="currentColor">
    <ellipse cx="230" cy="230" rx="188" ry="74" transform="rotate(-38 230 230)" opacity=".66"/>
    <ellipse cx="230" cy="230" rx="168" ry="82" transform="rotate(-24 230 230)" opacity=".42"/>
    <ellipse cx="230" cy="230" rx="143" ry="91" transform="rotate(-10 230 230)" opacity=".27"/>
    <ellipse class="sable-kit-orbit" cx="230" cy="230" rx="186" ry="104" stroke-dasharray="18 11" opacity=".6"/>
  </g>
  <circle cx="230" cy="230" r="14" fill="currentColor"/>
</svg>`

export const layouts = {
  fitness: {
    name: 'Training hero',
    usage: 'Place a headline, description and primary action in the copy slot. Use the art slot for requested imagery, or leave it empty for the built-in training visual.',
    markup: '<section data-sable-layout="fitness"><div data-sable-copy>…</div><div data-sable-art></div></section>',
    art: trainingVisual,
    css: `
[data-sable-layout="fitness"] {
  --sable-hero-accent: var(--sable-accent, #d9f976);
  display: block;
  position: relative;
  isolation: isolate;
  padding: clamp(2.25rem, 6vw, 6.75rem);
  background: var(--sable-hero-bg, #141814);
  color: var(--sable-hero-fg, #f5f5ed);
  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  border-radius: var(--sable-hero-radius, 1.75rem);
  overflow: clip;
}
:is([data-sable-layout="fitness"], [data-sable-layout="fitness"] > .sable-kit-hero-grid):has(> [data-sable-copy]):has(> [data-sable-art]) {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr);
  align-items: center;
  width: 100%;
  gap: clamp(1.25rem, 4vw, 4.5rem);
}
:is([data-sable-layout="fitness"], [data-sable-layout="fitness"] > .sable-kit-hero-grid) > :is([data-sable-copy], [data-sable-art]) { min-width: 0; }
[data-sable-layout="fitness"] :is(h1, [data-sable-headline]) {
  max-width: 13ch;
  font-size: clamp(2.75rem, 7.4vw, 7.25rem);
  line-height: .96;
  letter-spacing: -.07em;
  text-wrap: balance;
  margin-block: 0 .32em;
}
[data-sable-layout="fitness"] [data-sable-copy] > p { max-width: 47ch; line-height: 1.65; }
:is([data-sable-layout="fitness"], [data-sable-layout="fitness"] > .sable-kit-hero-grid) > [data-sable-art] {
  display: grid;
  place-items: center;
  aspect-ratio: 1.12;
  align-self: center;
  padding: clamp(.5rem, 2.5vw, 1.75rem);
  color: var(--sable-hero-accent);
  background: radial-gradient(ellipse at 58% 42%, color-mix(in srgb, currentColor 15%, transparent), transparent 72%);
}
:is([data-sable-layout="fitness"], [data-sable-layout="fitness"] > .sable-kit-hero-grid) > [data-sable-art] > :is(img, svg) {
  display: block;
  width: 100%;
  max-height: 32rem;
  object-fit: contain;
}
@media (max-width: 680px) {
  :is([data-sable-layout="fitness"], [data-sable-layout="fitness"] > .sable-kit-hero-grid):has(> [data-sable-copy]):has(> [data-sable-art]) { grid-template-columns: 1fr; }
  [data-sable-layout="fitness"] { padding: clamp(1.25rem, 6vw, 2.5rem); }
  :is([data-sable-layout="fitness"], [data-sable-layout="fitness"] > .sable-kit-hero-grid) > [data-sable-art] { max-width: 21rem; width: 100%; justify-self: center; }
}`
  },
  editorial: {
    name: 'Editorial split',
    usage: 'Use the asymmetric layout for an intro. Keep its art tied to the brand and use your own photo only when available.',
    markup: '<section data-sable-layout="editorial"><div data-sable-copy>…</div><div data-sable-art>…</div></section>',
    art: editorialVisual,
    css: `
:is([data-sable-layout="editorial"], [data-sable-layout="editorial"] > .sable-kit-hero-grid):has(> [data-sable-copy]):has(> [data-sable-art]) {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
  align-items: center;
  gap: clamp(1.5rem, 6vw, 6rem);
  padding-block: clamp(2.75rem, 9vw, 8rem);
}
:is([data-sable-layout="editorial"], [data-sable-layout="editorial"] > .sable-kit-hero-grid) > :is([data-sable-copy], [data-sable-art]) { min-width: 0; }
[data-sable-layout="editorial"] :is(h1, [data-sable-headline]) {
  font-size: clamp(2.75rem, 6.5vw, 6.75rem);
  line-height: 1;
  letter-spacing: -.055em;
  max-width: 13ch;
  text-wrap: balance;
  margin-block: 0 .35em;
}
:is([data-sable-layout="editorial"], [data-sable-layout="editorial"] > .sable-kit-hero-grid) > [data-sable-art] {
  display: grid;
  place-items: center;
  min-height: 14rem;
  aspect-ratio: 1.12;
  border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  border-radius: var(--sable-art-radius, 1rem);
  background: color-mix(in srgb, currentColor 5%, transparent);
  overflow: clip;
}
:is([data-sable-layout="editorial"], [data-sable-layout="editorial"] > .sable-kit-hero-grid) > [data-sable-art] > :is(img, svg) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
[data-sable-layout="editorial"] [data-sable-kit-art] {
  max-width: 24rem;
  max-height: 24rem;
  padding: clamp(.75rem, 2vw, 2rem);
  color: var(--sable-accent, currentColor);
}
@media (max-width: 680px) {
  :is([data-sable-layout="editorial"], [data-sable-layout="editorial"] > .sable-kit-hero-grid):has(> [data-sable-copy]):has(> [data-sable-art]) {
    grid-template-columns: 1fr;
    padding-block: clamp(1.75rem, 7vw, 4rem);
  }
}`
  },
  catalog: {
    name: 'Catalog grid',
    usage: 'Keep filters and navigation above the product grid. For real cards, put article or link elements directly in the grid.',
    markup: '<section data-sable-layout="catalog"><header>…</header><div data-sable-grid>…</div></section>',
    css: `
[data-sable-layout="catalog"] > [data-sable-grid] {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  align-items: stretch;
  gap: clamp(.875rem, 2vw, 1.75rem);
  margin-block-start: clamp(1rem, 3vw, 2.25rem);
}
[data-sable-layout="catalog"] > [data-sable-grid] > * { min-width: 0; }
[data-sable-layout="catalog"] > header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .75rem 1.5rem; }
[data-sable-layout="catalog"] img { max-width: 100%; height: auto; object-fit: cover; }
[data-sable-layout="catalog"] [data-sable-media] { aspect-ratio: 4 / 3; width: 100%; object-fit: cover; }
`
  },
  dashboard: {
    name: 'Dashboard grid',
    usage: 'Use the layout for the primary working surface. Put cards, reports or forms in the grid and mark larger items with data-sable-wide.',
    markup: '<section data-sable-layout="dashboard"><header>…</header><div data-sable-grid>…</div></section>',
    css: `
[data-sable-layout="dashboard"] > [data-sable-grid] {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  align-items: start;
  gap: clamp(.75rem, 1.8vw, 1.35rem);
  margin-block-start: 1.25rem;
}
[data-sable-layout="dashboard"] > [data-sable-grid] > * { min-width: 0; }
[data-sable-layout="dashboard"] > [data-sable-grid] > [data-sable-wide] { grid-column: 1 / -1; }
[data-sable-layout="dashboard"] > header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: .75rem 1rem;
  padding-block-end: 1rem;
  border-block-end: 1px solid color-mix(in srgb, currentColor 14%, transparent);
}
`
  }
}
