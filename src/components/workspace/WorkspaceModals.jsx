import { useEffect, useRef, useState } from 'react';
import { shareLink } from '../../lib/shareLinks';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, ExternalLink, GitBranch, Globe, X } from 'lucide-react';
import { projectSlug } from '../../lib/github';
import { GithubPushForm } from '../GithubPush';

export function ExportModal({ title, html, design, onClose }) {
  const [copied, setCopied] = useState(false);

  const downloadHtml = () => {
    if (!html) return;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectSlug(title)}.html`;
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
    link.download = `${projectSlug(title)}-design-system.json`;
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
          <GithubPushForm title={title} html={html} />
        </div>
      </div>
    </div>
  );
}

export function ShareModal({ title, html, owner, projectId, onClose }) {
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  const qr = useRef(null);

  useEffect(() => {
    let active = true;
    shareLink({ html, title, owner, projectId })
      .then(url => { if (active) setLink(url); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [html, title, owner, projectId, retry]);

  const handlePublish = async () => {
    if (!html || busy || checking) return;
    setBusy(true);
    setError('');
    try {
      const url = await shareLink({ html, title, owner, projectId }, true);
      setLink(url);
      navigator.clipboard?.writeText(url).catch(() => {});
    } catch (err) {
      setError(err.message || 'Could not publish project');
    } finally {
      setBusy(false);
    }
  };

  const downloadQR = () => {
    const svg = qr.current?.querySelector('svg');
    if (!svg) return;
    const file = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(file);
    anchor.download = projectSlug(title) + '-qr.svg';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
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
      <div className="ws-modal ws-share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ws-modal__header">
          <div>
            <h3>Share & Deploy</h3>
            <p>{link ? 'Saved link for this version' : 'Share your website with a public link and QR code'}</p>
          </div>
          <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="ws-modal__section">
          {checking ? (
            <p className="ws-modal__muted" role="status">Checking saved links…</p>
          ) : !link ? (
            <div className="ws-modal__share-init">
              <div className="ws-modal__share-badge">
                <Globe size={20} />
                <div>
                  <strong>Instant Live Deployment</strong>
                  <span>Publishes your generated HTML so anyone can open and test it.</span>
                </div>
              </div>
              {error && <>
                <p className="ws-modal__error">{error}</p>
                <button type="button" className="ws-secondary-btn" onClick={() => {
                  setChecking(true);
                  setError('');
                  setRetry(value => value + 1);
                }}>Check saved link again</button>
              </>}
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
              <p className="ws-modal__muted">Live link ready</p>
              <div className="ws-modal__url-row">
                <input aria-label="Live site URL" value={link} readOnly onFocus={(e) => e.currentTarget.select()} />
                <button type="button" className="ws-secondary-btn" onClick={copyLink}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <figure className="ws-share-qr" ref={qr}>
                <QRCodeSVG value={link} size={160} marginSize={4} level="M" title="QR code for the published site" />
                <figcaption>Scan to open the live site</figcaption>
                <button type="button" className="ws-secondary-btn" onClick={downloadQR}>
                  <Download size={14} /> Download QR
                </button>
              </figure>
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
          sandbox="allow-scripts allow-forms allow-popups allow-modals"
        />
      </div>
    </div>
  );
}
