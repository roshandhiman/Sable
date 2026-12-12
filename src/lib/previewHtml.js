export function buildPreviewHtml(html) {
  if (!html) return '';
  const base = '<base href="about:srcdoc">';
  const head = /<head\b[^>]*>/i;
  if (head.test(html)) return html.replace(head, (tag) => tag + base);

  const documentStart = /^(?:\s*<!doctype[^>]*>)?(?:\s*<html\b[^>]*>)?/i;
  return html.replace(documentStart, (start) => start + '<head>' + base + '</head>');
}
