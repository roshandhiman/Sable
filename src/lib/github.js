import { useCallback, useEffect, useRef, useState } from 'react';

export async function ghFetch(path, options = {}) {
  const res = await fetch('/api' + path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.details = data;
    throw error;
  }
  return data;
}

export const projectSlug = (title) =>
  String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'sable-project';

export const githubChannel = (flow) => 'sable-github-' + flow;

function connectGithub(signal) {
  const flow = crypto.randomUUID();
  const params = new URLSearchParams({ flow, origin: window.location.origin });
  const popup = window.open('/api/github/login?' + params, 'sable-github-oauth', 'popup,width=560,height=710');
  if (!popup) return Promise.reject(new Error('Allow popups for Sable, then try again.'));

  return new Promise((resolve, reject) => {
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(githubChannel(flow)) : null;
    const timeout = setTimeout(() => finish(new Error('GitHub authorization timed out. Try again.')), 5 * 60000);
    const onAbort = () => finish(signal.reason);
    const onWindowMessage = (event) => {
      if (event.origin === window.location.origin && event.source === popup) onResult(event.data);
    };
    const onResult = (data) => {
      if (data?.type !== 'sable-github' || data.flow !== flow) return;
      finish(data.connected ? null : new Error(data.error || 'GitHub authorization failed.'));
    };

    function finish(error) {
      clearTimeout(timeout);
      signal.removeEventListener('abort', onAbort);
      window.removeEventListener('message', onWindowMessage);
      channel?.close();
      if (!popup.closed) popup.close();
      if (error) reject(error);
      else resolve();
    }

    window.addEventListener('message', onWindowMessage);
    if (channel) channel.onmessage = (event) => onResult(event.data);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function useGithubConnection() {
  const [session, setSession] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const authorization = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    ghFetch('/github/session', { signal: controller.signal }).then(setSession)
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => {
      controller.abort();
      authorization.current?.abort();
    };
  }, []);

  async function connect() {
    if (authorization.current) return;
    const controller = new AbortController();
    authorization.current = controller;
    setConnecting(true);
    setError('');
    try {
      await connectGithub(controller.signal);
      const status = await ghFetch('/github/session', { signal: controller.signal });
      if (!status.connected) throw new Error('GitHub did not establish a session. Connect again.');
      setSession(status);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      if (authorization.current === controller) {
        authorization.current = null;
        setConnecting(false);
      }
    }
  }

  function cancel() {
    authorization.current?.abort();
  }

  const expire = useCallback(() => {
    setSession((current) => ({ ...current, connected: false }));
  }, []);

  async function disconnect() {
    setError('');
    try {
      await ghFetch('/github/logout', { method: 'POST', body: '{}' });
      expire();
    } catch (failure) {
      setError(failure.message);
    }
  }

  return { session, connecting, error, connect, cancel, disconnect, expire };
}
