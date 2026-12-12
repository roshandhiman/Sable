import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, GitBranch, Globe, X } from 'lucide-react';
import { getGithubToken, ghFetch } from '../../lib/github';

const slugify = (value) =>
  String(value || 'sable-site')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'sable-site';

export function ExportModal({ title, html, design, onClose }) {
  const [copied, setCopied] = useState(false);
  const [repoName, setRepoName] = useState(() => slugify(title));
  const [isPrivate, setIsPrivate] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [pushResult, setPushResult] = useState(null);
  const [pushError, setPushError] = useState('');
  const connected = Boolean(getGithubToken());

  const downloadHtml = () => {
    if (!html) return;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slugify(title)}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const downloadTokens = () => {
    if (!design) return;
    const blob = new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slugify(title)}-design-system.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const copyCode = () => {
    if (!html) return;
    navigator.clipboard?.writeText(html).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }).catch(() => {});
  };

  const handleGithubPush = async () => {
    if (!html || !repoName.trim() || pushing) return;
    setPushing(true);
    setPushError('');
    try {
      const data = await ghFetch('/github/push', {
        method: 'POST',
        body: JSON.stringify({
          name: repoName.trim(),
          description: title || 'Generated with Sable',
          private: isPrivate,
          html,
        }),
      });
      setPushResult(data);
    } catch (err) {
      setPushError(err.message || 'Push failed');
    } finally {
      setPushing(false);
    }
  };

  return (
    <div className="ws-modal-backdrop" onClick={onClose}>
      <div className="ws-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ws-modal__header">
          <div>
            <h3>Export Project</h3>
            <p>Download production bundle or push to GitHub</p>
          </div>
          <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="ws-modal__section">
          <div className="ws-modal__actions-grid">
            <button
              type="button"
              className="ws-modal__action-card"
              onClick={downloadHtml}
              disabled={!html}
            >
              <Download size={18} />
              <div>
                <strong>Download index.html</strong>
                <span>Self-contained HTML, CSS & JS</span>
              </div>
            </button>

            <button
              type="button"
              className="ws-modal__action-card"
              onClick={copyCode}
              disabled={!html}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              <div>
                <strong>{copied ? 'Copied HTML' : 'Copy HTML Code'}</strong>
                <span>Copy complete source to clipboard</span>
              </div>
            </button>

            <button
              type="button"
              className="ws-modal__action-card"
              onClick={downloadTokens}
              disabled={!design}
            >
              <Download size={18} />
              <div>
                <strong>Design System JSON</strong>
                <span>Export colors, fonts & tokens</span>
              </div>
            </button>
          </div>
        </div>

        <div className="ws-modal__divider" />

        <div className="ws-modal__section">
          <div className="ws-modal__subhead">
            <GitBranch size={15} />
            <span>Push to GitHub Repository</span>
          </div>
          {!connected ? (
            <p className="ws-modal__muted">
              Connect GitHub from the GitHub page to push directly to a repository.
            </p>
          ) : pushResult ? (
            <div className="ws-modal__success-box">
              <span>{pushResult.created ? 'Created repository and pushed index.html' : 'Updated index.html'}</span>
              <a href={pushResult.repo_url} target="_blank" rel="noreferrer">
                Open Repository <ExternalLink size={13} />
              </a>
            </div>
          ) : (
            <div className="ws-modal__gh-form">
              <input
                type="text"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                placeholder="repository-name"
              />
              <label className="ws-modal__checkbox">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                />
                <span>Private repository</span>
              </label>
              {pushError && <p className="ws-modal__error">{pushError}</p>}
              <button
                type="button"
                className="ws-primary-btn"
                onClick={handleGithubPush}
                disabled={pushing || !html || !repoName.trim()}
              >
                {pushing ? 'Pushing...' : 'Create Repo & Push'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ShareModal({ title, html, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);

  const handlePublish = async () => {
    if (!html || busy) return;
    setBusy(true);
    setError('');
    try {
      const data = await ghFetch('/publish', {
        method: 'POST',
        body: JSON.stringify({ title: title || 'Sable Project', html }),
      });
      const url = `${window.location.origin}/deployed/${data.slug}`;
      setLink(url);
      navigator.clipboard?.writeText(url).catch(() => {});
    } catch (err) {
      setError(err.message || 'Could not publish project');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = () => {
    if (!link) return;
    navigator.clipboard?.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  return (
    <div className="ws-modal-backdrop" onClick={onClose}>
      <div className="ws-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ws-modal__header">
          <div>
            <h3>Share & Deploy</h3>
            <p>Publish live on Sable and get a shareable URL</p>
          </div>
          <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="ws-modal__section">
          {!link ? (
            <div className="ws-modal__share-init">
              <div className="ws-modal__share-badge">
                <Globe size={20} />
                <div>
                  <strong>Instant Live Deployment</strong>
                  <span>Publishes your generated HTML so anyone can open and test it.</span>
                </div>
              </div>
              {error && <p className="ws-modal__error">{error}</p>}
              <button
                type="button"
                className="ws-primary-btn"
                onClick={handlePublish}
                disabled={busy || !html}
              >
                {busy ? 'Publishing...' : 'Publish Live Link'}
              </button>
            </div>
          ) : (
            <div className="ws-modal__share-done">
              <p className="ws-modal__muted">Live URL generated and copied to clipboard:</p>
              <div className="ws-modal__url-row">
                <input value={link} readOnly onFocus={(e) => e.currentTarget.select()} />
                <button type="button" className="ws-secondary-btn" onClick={copyLink}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <a className="ws-primary-btn ws-link-btn" href={link} target="_blank" rel="noreferrer">
                Open Live Site <ExternalLink size={14} />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FullscreenPreviewModal({ title, previewHtml, onClose }) {
  return (
    <div className="ws-fullscreen-backdrop" onClick={onClose}>
      <div className="ws-fullscreen-frame" onClick={(e) => e.stopPropagation()}>
        <div className="ws-fullscreen-bar">
          <span>{title || 'Live Preview'}</span>
          <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close fullscreen">
            <X size={16} />
          </button>
        </div>
        <iframe
          title="fullscreen-preview"
          srcDoc={previewHtml}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
        />
      </div>
    </div>
  );
}
