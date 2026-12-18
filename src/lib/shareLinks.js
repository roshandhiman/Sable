import { ghFetch } from './github.js';

const pending = new Map();
const memory = new Map();

export function validLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      /^\/deployed\/[a-z0-9-]+-[a-f0-9]{8}$/.test(url.pathname);
  } catch {
    return false;
  }
}

async function version(html, owner, projectId) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(html));
  const digest = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  return { digest, key: 'sable.share.' + (owner || 'guest') + '.' + projectId + '.' + digest };
}

// Closing Share must not interrupt a publish or create a second one on reopen.
export async function shareLink({ html, title, owner, projectId }, publish = false) {
  const { digest, key } = await version(html, owner, projectId);
  if (pending.has(key)) return pending.get(key);
  let saved = memory.get(key);
  try { saved ||= localStorage.getItem(key); } catch { /* Storage may be blocked. */ }
  if (validLink(saved)) return saved;

  const task = ghFetch(publish ? '/publish' : '/publish/lookup', {
    method: 'POST',
    body: JSON.stringify(publish ? { title, html } : { title, digest }),
  }).then(({ url }) => {
    if (!publish && url === null) return '';
    if (!validLink(url)) throw new Error('Sable did not return a public link.');
    memory.set(key, url);
    try { localStorage.setItem(key, url); } catch { /* Recover by digest next time. */ }
    return url;
  }).finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}
