const loaderRequest = /\b(?:with|add|include|show)\s+(?:(?:a|an|and)\s+)?(?:loading\s+(?:screen|animation|aniamtion)|preloader)(?:\s+to\s+(?:the\s+)?(?:website|site|page))?\b/i
const excludedLoader = /\b(?:no|without|avoid|do not add|don't add)\s+(?:(?:a|an)\s+)?(?:loading\s+(?:screen|animation|aniamtion)|preloader)\b/i
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => entities[char])
}

export function readLoadingRequest(prompt) {
  const match = excludedLoader.test(prompt) ? null : prompt.match(loaderRequest)
  return { loader: Boolean(match), remaining: match ? prompt.replace(match[0], ' ') : prompt }
}

export function addLoadingScreen(html, name) {
  const overlay = '<div id="event-loading" role="status" aria-label="Loading page" hidden><strong>' + escapeHtml(name) + '</strong><span>Loading…</span></div>'
  const styles = '#event-loading:not([hidden]){position:fixed;inset:0;z-index:100;display:grid;place-content:center;gap:1rem;text-align:center;background:var(--orange, var(--accent));color:var(--ink);pointer-events:none}#event-loading strong{font:900 clamp(2.5rem,9vw,6rem)/1 Arial,sans-serif;overflow-wrap:anywhere}#event-loading span{justify-self:center;background:var(--lime, var(--paper));border:2px solid;padding:.45rem .8rem;font:700 .9rem monospace;box-shadow:4px 4px var(--ink)}#event-loading span::after{content:"";display:block;height:2px;margin-top:5px;background:currentColor;transform-origin:left;animation:starter-loading-progress 650ms ease-in-out alternate infinite}@keyframes starter-loading-progress{from{transform:scaleX(.14)}to{transform:scaleX(1)}}'
  const script = [
    "const eventLoading = document.getElementById('event-loading');",
    "if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {",
    "  eventLoading.hidden = false;",
    "  const started = performance.now();",
    "  const reveal = () => setTimeout(() => eventLoading.remove(), Math.max(0, 450 - (performance.now() - started)));",
    "  if (document.readyState === 'complete') reveal();",
    "  else window.addEventListener('load', reveal, { once: true });",
    "  setTimeout(() => eventLoading.remove(), 1600);",
    "} else eventLoading.remove();"
  ].join('\n')
  return html.replace('</style>', () => styles + '\n</style>')
    .replace('<body>', () => '<body>\n' + overlay + '\n<script>\n' + script + '\n</script>')
}
