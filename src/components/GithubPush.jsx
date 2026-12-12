import { useState } from 'react';
import { ExternalLink, GitBranch, X } from 'lucide-react';
import { ghFetch, projectSlug, useGithubConnection } from '../lib/github';

export function GithubConnectButton({ connection }) {
  const { session, connecting, connect, cancel, error } = connection;
  return (
    <>
      {session?.configured === false && (
        <p className="ws-modal__muted">Add the GitHub OAuth client ID and secret to backend/.env to enable connection.</p>
      )}
      {error && <p className="ws-modal__error" role="alert">{error}</p>}
      <button type="button" className="ws-primary-btn" onClick={connecting ? cancel : connect}>
        {connecting ? 'Cancel authorization' : 'Connect my GitHub'}
      </button>
    </>
  );
}

export function GithubPushForm({ title, html }) {
  const connection = useGithubConnection();
  const [name, setName] = useState(() => projectSlug(title));
  const [isPrivate, setPrivate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [pendingRepo, setPendingRepo] = useState(null);

  async function push(event) {
    event.preventDefault();
    if (!html || !name.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const uploaded = await ghFetch('/github/push', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), description: title, private: isPrivate, html, retry: pendingRepo?.retry }),
      });
      setResult(uploaded);
    } catch (failure) {
      if (failure.status === 401) connection.expire();
      setPendingRepo(failure.details?.retry ? failure.details : null);
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  if (result) return (
    <div className="ws-modal__success-box" role="status">
      <span>Website pushed as index.html.</span>
      <a href={result.repo_url} target="_blank" rel="noreferrer">
        Open repository <ExternalLink size={13} />
      </a>
    </div>
  );

  if (!connection.session?.connected) return <GithubConnectButton connection={connection} />;

  return (
    <form className="ws-modal__gh-form" onSubmit={push}>
      <label>
        Repository name
        <input type="text" value={name} onChange={(event) => setName(event.target.value)}
          maxLength={100} placeholder="repository-name" required disabled={busy || Boolean(pendingRepo)} />
      </label>
      <label className="ws-modal__checkbox">
        <input type="checkbox" checked={isPrivate} onChange={(event) => setPrivate(event.target.checked)}
          disabled={busy || Boolean(pendingRepo)} />
        <span>Private repository</span>
      </label>
      {error && <p className="ws-modal__error" role="alert">{error}</p>}
      {pendingRepo?.repo_url && <a href={pendingRepo.repo_url} target="_blank" rel="noreferrer">Open created repository</a>}
      <button type="submit" className="ws-primary-btn" disabled={busy || !html || !name.trim()}>
        {busy ? 'Pushing…' : pendingRepo ? 'Retry upload' : 'Create repo & push'}
      </button>
    </form>
  );
}

export function GithubPushModal({ title, html, onClose }) {
  return (
    <div className="ws-modal-backdrop" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label="Push to GitHub" className="ws-modal"
        onClick={(event) => event.stopPropagation()}>
        <header className="ws-modal__header">
          <h3><GitBranch size={16} /> Push to GitHub</h3>
          <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </header>
        <div className="ws-modal__section">
          <GithubPushForm title={title} html={html} />
        </div>
      </section>
    </div>
  );
}
