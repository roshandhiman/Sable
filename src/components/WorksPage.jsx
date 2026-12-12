import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, FolderOpen, GitBranch, Plus, Send, Trash2 } from 'lucide-react';
import RippleDistortion from './ui/RippleDistortion';
import { ghFetch } from '../lib/github';
import { GithubPushModal } from './GithubPush';
import { getSessionUser } from '../lib/supabase';
import { deleteWork, loadWorks } from '../lib/works';
import './WorksPage.css';

function DeployModal({ work, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');

  const deploy = async () => {
    setBusy(true);
    setError('');
    try {
      const data = await ghFetch('/publish', {
        method: 'POST',
        body: JSON.stringify({ title: work.title, html: work.html }),
      });
      const url = `${window.location.origin}/deployed/${data.slug}`;
      setLink(url);
      navigator.clipboard?.writeText(url).catch(() => {});
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1001, background: 'rgba(0,0,0,0.85)', display: 'grid', placeItems: 'center', backdropFilter: 'blur(8px)' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(30rem, 90vw)', background: '#000', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '16px', padding: '1.5rem', fontFamily: 'ui-monospace, monospace', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.7rem' }}>
          <h2 style={{ margin: 0, fontSize: '1rem' }}>Deploy project</h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 0, color: '#fff', fontSize: '1.3rem', cursor: 'pointer' }}>×</button>
        </div>
        {!link ? <>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', lineHeight: 1.5 }}>Publish this project on your Sable domain and get a shareable link.</p>
          {error && <p style={{ color: '#f87171', fontSize: '0.8rem' }}>{error}</p>}
          <button type="button" onClick={deploy} disabled={busy} style={{ background: '#fff', color: '#000', border: 0, borderRadius: '8px', padding: '0.7rem 1.1rem', cursor: busy ? 'wait' : 'pointer', fontFamily: 'inherit', fontWeight: 700 }}>
            {busy ? 'Deploying…' : 'Deploy'}
          </button>
        </> : <>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', lineHeight: 1.5 }}>Your website is live. The link has been copied.</p>
          <input value={link} readOnly onFocus={e => e.currentTarget.select()} style={{ width: '100%', boxSizing: 'border-box', padding: '0.7rem', background: 'rgba(255,255,255,0.06)', color: '#fff', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '7px', fontFamily: 'inherit', fontSize: '0.72rem' }} />
          <div style={{ marginTop: '0.8rem', display: 'flex', gap: '0.6rem' }}>
            <a href={link} target="_blank" rel="noreferrer" style={{ color: '#000', background: '#fff', padding: '0.55rem 0.8rem', borderRadius: '7px', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700 }}>Open site ↗</a>
            <button type="button" onClick={() => navigator.clipboard?.writeText(link)} style={{ color: '#fff', background: 'transparent', padding: '0.55rem 0.8rem', borderRadius: '7px', border: '1px solid rgba(255,255,255,0.2)', fontFamily: 'inherit', cursor: 'pointer' }}>Copy link</button>
          </div>
        </>}
      </div>
    </div>
  );
}

function ProjectCard({ work, onPush, onPublish, onDelete }) {
  const previewRef = useRef(null);
  const [scale, setScale] = useState(0.25);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1280));
    observer.observe(previewRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <article className="works-card">
      <Link className="works-card__open" to={`/workspace/${work.id}`} aria-label={`Open ${work.title}`}>
        <div className="works-card__preview" ref={previewRef}>
          <iframe title={`${work.title} preview`} srcDoc={work.html} sandbox="allow-scripts"
            loading="lazy" tabIndex={-1} aria-hidden="true" style={{ transform: `scale(${scale})` }} />
        </div>
        <div className="works-card__info">
          <div>
            <h2 title={work.title}>{work.title}</h2>
            <time dateTime={Number.isFinite(work.savedAt) ? new Date(work.savedAt).toISOString() : undefined}>
              {Number.isFinite(work.savedAt) ? new Date(work.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
            </time>
          </div>
          <ArrowUpRight size={17} aria-hidden="true" />
        </div>
      </Link>
      <div className="works-card__actions">
        <button type="button" title="Push to GitHub" aria-label={`Push ${work.title} to GitHub`} onClick={onPush}><GitBranch size={16} /></button>
        <button type="button" title="Publish and share" aria-label={`Publish ${work.title}`} onClick={onPublish}><Send size={16} /></button>
        <button type="button" title="Delete project" aria-label={`Delete ${work.title}`} onClick={onDelete}><Trash2 size={16} /></button>
      </div>
    </article>
  );
}

export default function WorksPage() {
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pushTarget, setPushTarget] = useState(null);
  const [deployTarget, setDeployTarget] = useState(null);

  useEffect(() => {
    let active = true;
    getSessionUser().then((user) => loadWorks(user?.id || null))
      .then((list) => { if (active) setWorks(list); })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleDelete = async (work) => {
    try {
      await deleteWork(work);
      setWorks((list) => list.filter((item) => item.id !== work.id));
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <main className="works-library">
      <div className="works-library__background" aria-hidden="true">
        <RippleDistortion
          src="https://images.unsplash.com/photo-1782977389500-dd7adad33ebe?q=80&w=1800&auto=format&fit=crop"
          brushSize={160} strength={0.13} swirl={1} rings={3}
          grayscale trigger="hover" quality="low" style={{ width: '100%', height: '100%' }}
        />
      </div>
      <div className="works-library__content">
        <header className="works-library__header">
          <div>
            <Link className="works-library__back" to="/app"><ArrowLeft size={15} /> Sable</Link>
            <h1>My Works</h1>
          </div>
          <Link className="works-library__new" to="/workspace"><Plus size={17} /> New project</Link>
        </header>
        {error && <p role="alert" className="works-library__error">{error}</p>}
        {loading ? (
          <p role="status" className="works-library__message">Opening your projects…</p>
        ) : works.length ? (
          <div className="works-library__grid" aria-label="Saved projects">
            {works.map((work) => (
              <ProjectCard key={work.id} work={work} onPush={() => setPushTarget(work)}
                onPublish={() => setDeployTarget(work)} onDelete={() => handleDelete(work)} />
            ))}
          </div>
        ) : !error && (
          <div className="works-library__empty">
            <FolderOpen size={25} aria-hidden="true" />
            <h2>No projects yet</h2>
            <p>Your first project will appear here when generation finishes.</p>
          </div>
        )}
      </div>
      {pushTarget && <GithubPushModal title={pushTarget.title} html={pushTarget.html} onClose={() => setPushTarget(null)} />}
      {deployTarget && <DeployModal work={deployTarget} onClose={() => setDeployTarget(null)} />}
    </main>
  );
}
