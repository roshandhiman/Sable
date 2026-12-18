import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, FolderOpen, GitBranch, Plus, Send, Trash2 } from 'lucide-react';
import RippleDistortion from './ui/RippleDistortion';
import { ShareModal } from './workspace/WorkspaceModals';
import { GithubPushModal } from './GithubPush';
import { getSessionUser } from '../lib/supabase';
import { deleteWork, loadWorks } from '../lib/works';
import './WorksPage.css';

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
      {deployTarget && <ShareModal title={deployTarget.title} html={deployTarget.html} onClose={() => setDeployTarget(null)} />}
    </main>
  );
}
