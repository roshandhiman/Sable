import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  CornerDownRight,
  Download,
  ExternalLink,
  FolderOpen,
  GitBranch,
  Hand,
  HelpCircle,
  Home,
  Lightbulb,
  Maximize2,
  Menu,
  Minus,
  Monitor,
  MousePointer2,
  Plus,
  Redo2,
  RefreshCw,
  Share2,
  Smartphone,
  Sparkles,
  Square,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-javascript';
import AuthModal from './AuthModal';
import { GithubPushModal } from './GithubPush';
import ElectricBorder from './ui/ElectricBorder';
import AgentActivity from './workspace/AgentActivity';
import ElapsedTime from './workspace/ElapsedTime';
import DesignSystemBoard from './workspace/DesignSystemBoard';
import { ExportModal, FullscreenPreviewModal, ShareModal } from './workspace/WorkspaceModals';
import { buildPreviewHtml } from '../lib/previewHtml';
import { displayName, getSessionUser, supabase } from '../lib/supabase';
import { loadWork, loadWorks, saveWorkLocally, syncWork } from '../lib/works';
import './Workspace.css';

const FALLBACK_MODELS = [{ id: 'auto-free', label: 'Auto (Free)' }];

const INITIAL_BOARDS = {
  design: { x: 40, y: 40, width: 420, height: 640 },
  code: { x: 500, y: 40, width: 540, height: 620 },
  preview: { x: 1080, y: 40, width: 720, height: 620 },
};

const BOARD_LABELS = { design: 'Palette', code: 'Code', preview: 'Preview' };
const CORNERS = { tl: 'top left', tr: 'top right', bl: 'bottom left', br: 'bottom right' };
const RESIZE_KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

function resizeBoard(board, corner, dx, dy) {
  const fromLeft = corner.endsWith('l');
  const fromTop = corner.startsWith('t');
  const width = Math.round(Math.min(2400, Math.max(300, board.width + dx * (fromLeft ? -1 : 1))));
  const height = Math.round(Math.min(1800, Math.max(220, board.height + dy * (fromTop ? -1 : 1))));
  return {
    x: fromLeft ? board.x + board.width - width : board.x,
    y: fromTop ? board.y + board.height - height : board.y,
    width,
    height,
  };
}

const cleanLiveHtml = (raw) =>
  String(raw || '').trim()
    .replace(/^```(?:html)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

function readStorage(storage, key) {
  try {
    return JSON.parse(storage.getItem(key)) || {};
  } catch {
    return {};
  }
}

function draftKey(owner, id) {
  return 'sable.workspace.draft.' + (owner || 'guest') + '.' + id;
}

function removeDraft(owner, id) {
  try {
    localStorage.removeItem(draftKey(owner, id));
  } catch {
    return;
  }
}

function readDraft(owner, id) {
  const draft = readStorage(localStorage, draftKey(owner, id));
  return typeof draft.html === 'string' && typeof draft.prompt === 'string' && draft.html.length <= 160000
    ? draft
    : null;
}

function restoreWork(work) {
  if (work.workspace?.versions?.[work.workspace.versionIndex]?.html === work.html) return work.workspace;
  return {
    started: true,
    versions: [{ html: work.html, design: null, provider: '', requests: [] }],
    versionIndex: 0,
    turns: [],
  };
}

function workRecord({ id, owner, title, model, versions, versionIndex, turns }) {
  const updatedAt = Date.now();
  let first = Math.max(0, versionIndex - 4);
  let last = Math.min(versions.length, versionIndex + 5);
  while (last - first > 1 && JSON.stringify(versions.slice(first, last)).length > 1500000) {
    if (last > versionIndex + 1) last--;
    else first++;
  }
  return {
    id, owner, title, html: versions[versionIndex].html, savedAt: updatedAt,
    workspace: { started: true, model, versions: versions.slice(first, last), versionIndex: versionIndex - first,
      turns: turns.filter((turn) => turn.done), updatedAt },
  };
}

function recentRequests(requests) {
  if (!requests.length) return [];
  const result = [];
  let remaining = 20000;
  for (const request of requests.slice(1).reverse()) {
    if (request.length > remaining) break;
    result.unshift(request);
    remaining -= request.length;
  }
  return [requests[0], ...result];
}

export default function Workspace() {
  const { projectId } = useParams();
  const { key, state } = useLocation();
  return <OpenWorkspace key={projectId || key} id={projectId} legacyKey={key} initialState={state} />;
}

function OpenWorkspace({ id, legacyKey, initialState }) {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function open() {
      const user = await getSessionUser();
      const owner = user?.id || null;
      if (!active) return;
      if (id) {
        const hasDraft = Boolean(readDraft(owner, id));
        const work = await loadWork(owner, id, { preferLocal: Boolean(initialState?.newProject) })
          .catch((error) => { if (hasDraft) return null; throw error; });
        if (!active) return;
        if (!work && !initialState?.newProject && !hasDraft) throw new Error('This project could not be found.');
        setLoaded({ owner: work ? work.owner : owner, work });
        return;
      }

      const legacyStorageKey = `sable.workspace.v2.${legacyKey}`;
      const previous = readStorage(sessionStorage, legacyStorageKey);
      const snapshot = previous.versions?.[previous.versionIndex];
      let nextId = crypto.randomUUID();
      if (snapshot?.html) {
        const works = await loadWorks(owner);
        if (!active) return;
        const title = snapshot.design?.brandName || snapshot.requests?.[0] || 'Untitled project';
        const matches = works.filter((work) => !work.workspace && work.title === title && work.html === snapshot.html);
        const match = matches.length === 1 ? matches[0] : null;
        nextId = match?.id || nextId;
        const work = workRecord({ ...previous, id: nextId, owner: match ? match.owner : owner, title });
        await saveWorkLocally(work);
        syncWork(work).catch(() => {});
        const previousCanvas = sessionStorage.getItem(legacyStorageKey + '.canvas');
        if (previousCanvas) localStorage.setItem(`sable.workspace.canvas.${nextId}`, previousCanvas);
      }
      if (active) navigate('/workspace/' + nextId, { replace: true, state: { ...initialState, newProject: true } });
    }
    open().catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [id, legacyKey, initialState, navigate]);

  if (loaded) return <WorkspaceSession id={id} owner={loaded.owner} work={loaded.work} initialState={initialState} />;
  return <main className="ws-root ws-loading" aria-busy={!error}>
    <p>{error || 'Opening workspace…'}</p>
    {error && <Link to="/works">Back to My Works</Link>}
  </main>;
}

function WorkspaceSession({ id, owner, work, initialState }) {
  const navigate = useNavigate();
  const canvasKey = `sable.workspace.canvas.${id}`;
  const [restored] = useState(() => ({ ...(work ? restoreWork(work) : {}), ...readStorage(localStorage, canvasKey) }));
  const initialPrompt = initialState?.prompt;
  const initialModel = initialState?.model || FALLBACK_MODELS[0].id;
  const saved = restored.versions?.[restored.versionIndex];
  const [pausedDraft, setPausedDraft] = useState(() => saved ? null : readDraft(owner, id));

  const [models, setModels] = useState(FALLBACK_MODELS);
  const [selectedModel, setSelectedModel] = useState(restored.model || pausedDraft?.model || initialModel);
  const [turns, setTurns] = useState(restored.turns || []);
  const [activeDesign, setActiveDesign] = useState(saved?.design || pausedDraft?.design || null);
  const [displayedCode, setDisplayedCode] = useState(saved?.html || cleanLiveHtml(pausedDraft?.html));
  const [fullCode, setFullCode] = useState(saved?.html || '');
  const [codingStarted, setCodingStarted] = useState(Boolean(saved?.html || pausedDraft?.html));
  const [previewReady, setPreviewReady] = useState(Boolean(saved?.html));
  const [usedProvider, setUsedProvider] = useState(saved?.provider || '');
  const [tryingProvider, setTryingProvider] = useState('');
  const [phase, setPhase] = useState(saved?.html ? 'ready' : 'idle');
  const isGenerating = phase === 'thinking' || phase === 'streaming' || phase === 'reviewing';
  const [composerText, setComposerText] = useState(pausedDraft?.prompt || '');
  const [contextChip, setContextChip] = useState(saved?.design?.brandName || '');
  const [versions, setVersions] = useState(restored.versions || []);
  const [versionIndex, setVersionIndex] = useState(restored.versionIndex ?? -1);

  const [boardLayout, setBoardLayout] = useState(restored.boardLayout || INITIAL_BOARDS);
  const [selectedBoard, setSelectedBoard] = useState(restored.selectedBoard || 'design');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);
  const [toolMode, setToolMode] = useState('select');
  const [zoom, setZoom] = useState(restored.zoom ?? 0.54);
  const [pan, setPan] = useState(restored.pan || { x: 32, y: 36 });
  const [isPanning, setIsPanning] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [pushOpen, setPushOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [saveStatus, setSaveStatus] = useState(work ? 'Saved' : '');
  const [collapsedThoughts, setCollapsedThoughts] = useState({});

  const canvasRef = useRef(null);
  const codePreRef = useRef(null);
  const chatEndRef = useRef(null);
  const composerRef = useRef(null);
  const abortRef = useRef(null);
  const startedPromptRef = useRef(Boolean(restored.started || pausedDraft));
  const flushDraftRef = useRef(null);
  const spaceDownRef = useRef(false);
  const dragActionRef = useRef(null);
  const boardLayoutRef = useRef(restored.boardLayout || INITIAL_BOARDS);
  const resizeRef = useRef(null);
  const saveRevision = useRef(0);

  useEffect(() => {
    boardLayoutRef.current = boardLayout;
  }, [boardLayout]);

  useEffect(() => {
    fetch('/api/models')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length) {
          setModels(data);
          setSelectedModel((current) => data.some((model) => model.id === current) ? current : data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!supabase) return;
    getSessionUser().then((user) => setAuthUser(user ? displayName(user) : null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ? displayName(session.user) : null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!activeDesign?.fonts || activeDesign.systemFonts) return;
    const families = [
      activeDesign.fonts.display?.name,
      activeDesign.fonts.body?.name,
      activeDesign.fonts.code?.name,
    ]
      .filter(Boolean)
      .map((name) => `family=${encodeURIComponent(name)}:wght@400;500;600;700;800`)
      .join('&');
    if (!families) return;
    const existing = document.getElementById('sable-dynamic-fonts');
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    if (existing) {
      existing.setAttribute('href', href);
    } else {
      const link = document.createElement('link');
      link.id = 'sable-dynamic-fonts';
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
  }, [activeDesign]);

  const fitBoards = useCallback((keys) => {
    const el = canvasRef.current;
    if (!el) return;
    const layout = boardLayoutRef.current;
    const targets = (keys || Object.keys(layout))
      .map((k) => layout[k])
      .filter(Boolean);
    if (!targets.length) return;
    const rect = el.getBoundingClientRect();
    const minX = Math.min(...targets.map((b) => b.x));
    const minY = Math.min(...targets.map((b) => b.y));
    const maxX = Math.max(...targets.map((b) => b.x + b.width));
    const maxY = Math.max(...targets.map((b) => b.y + (b.height || 580)));
    const contentW = Math.max(maxX - minX, 360);
    const contentH = Math.max(maxY - minY, 360);
    const pad = 64;
    const scaleX = (rect.width - pad * 2) / contentW;
    const scaleY = (rect.height - pad * 2) / contentH;
    const nextZoom = Math.min(Math.max(Math.min(scaleX, scaleY), 0.25), 0.92);
    const nextX = (rect.width - contentW * nextZoom) / 2 - minX * nextZoom;
    const nextY = (rect.height - contentH * nextZoom) / 2 - minY * nextZoom;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({ x: Math.round(nextX), y: Math.round(nextY) });
  }, []);

  const visibleBoardKeys = useMemo(() => {
    const keys = [];
    if (activeDesign) keys.push('design');
    if (codingStarted || displayedCode) keys.push('code');
    if (previewReady && fullCode) keys.push('preview');
    return keys;
  }, [activeDesign, codingStarted, displayedCode, previewReady, fullCode]);

  const focusBoard = useCallback((key) => {
    fitBoards([key]);
    setSelectedBoard(key);
  }, [fitBoards]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName)) {
        spaceDownRef.current = true;
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        spaceDownRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const persistWork = useCallback((nextVersions, index, nextTurns, model) => {
    const snapshot = nextVersions[index];
    const record = workRecord({
      id, owner, title: snapshot.design?.brandName || work?.title || snapshot.requests[0] || 'Untitled project',
      model, versions: nextVersions, versionIndex: index, turns: nextTurns,
    });
    const revision = ++saveRevision.current;
    setSaveStatus('Saving…');
    const show = (status) => { if (saveRevision.current === revision) setSaveStatus(status); };
    saveWorkLocally(record).then(() => {
      show('Saved on this device');
      syncWork(record).then((synced) => { if (synced) show('Synced'); })
        .catch(() => show('Saved on device · sync unavailable'));
    }).catch(() => show('Could not save project'));
  }, [id, owner, work?.title]);

  const runGeneration = useCallback(
    async (promptText, modelId, previous = {}) => {
      const trimmed = String(promptText || '').trim();
      if (!trimmed || abortRef.current) return;

      const { html: existingHtml = '', requests = [], turns: previousTurns = [], versions: previousVersions = [], design: previousDesign = null,
        provider: previousProvider = '', versionIndex: previousVersion = -1, resume } = previous;
      const controller = new AbortController();
      abortRef.current = controller;

      const turnId = `turn-${Date.now()}`;
      const startedAt = Date.now();
      const newTurn = {
        id: turnId,
        prompt: trimmed,
        editing: Boolean(existingHtml),
        thinkingText: '',
        design: null,
        provider: '',
        summary: '',
        error: '',
        startedAt,
        durationSec: 0,
        done: false,
      };

      setTurns((prev) => [...prev, newTurn]);
      setPhase('thinking');
      setUsedProvider('');
      setTryingProvider('');
      if (!existingHtml) {
        setDisplayedCode(cleanLiveHtml(resume?.html));
        setCodingStarted(Boolean(resume?.html));
        setActiveDesign(resume?.design || null);
        setFullCode('');
        setContextChip('');
      }

      const updateTurn = (updater) => {
        setTurns((prev) => prev.map((t) => (t.id === turnId ? updater(t) : t)));
      };

      let raw = resume?.html || '';
      let completed = false;
      let reviewedHtml;
      let validatedHtml;
      let validatedSummary = '';
      let reviewTimer;
      let agentActivity = {};
      let responseSummary = '';
      let codeTimer = null;
      let latestDesign = resume?.design || null;
      let latestProvider = resume?.provider || '';
      let thinkingText = '';

      let lastDraftSave = 0;
      const checkpointDraft = () => {
        if (existingHtml || validatedHtml || raw.length > 160000 || !/<!doctype html\b|<html\b/i.test(raw)) return null;
        const draft = { html: raw, prompt: trimmed, model: modelId, design: latestDesign, provider: latestProvider };
        lastDraftSave = Date.now();
        try {
          localStorage.setItem(draftKey(owner, id), JSON.stringify(draft));
        } catch {
          return { ...draft, inMemory: true };
        }
        return draft;
      };
      const clearDraft = () => {
        removeDraft(owner, id);
        setPausedDraft(null);
      };
      flushDraftRef.current = checkpointDraft;
      window.addEventListener('pagehide', checkpointDraft);

      const flushCode = () => {
        codeTimer = null;
        if (abortRef.current !== controller || controller.signal.aborted) return;
        const completeLinesEnd = raw.lastIndexOf('\n');
        setDisplayedCode(completeLinesEnd < 0 ? '' : cleanLiveHtml(raw.slice(0, completeLinesEnd + 1)));
      };
      const scheduleCode = () => {
        if (codeTimer === null) codeTimer = setTimeout(flushCode, 80);
      };

      const elapsedSeconds = () => Math.floor((Date.now() - startedAt) / 1000);

      const showPreview = (html, focus) => {
        setActiveDesign(latestDesign || previousDesign);
        setContextChip((latestDesign || previousDesign)?.brandName || '');
        setUsedProvider(latestProvider);
        setDisplayedCode(html);
        setFullCode(html);
        setPreviewReady(true);
        if (focus) {
          setSelectedBoard('preview');
          if (!existingHtml) fitBoards(['design', 'code', 'preview']);
        }
      };

      const saveResult = (html, summary, activity, publish) => {
        const nextTurns = [...previousTurns, {
          ...newTurn,
          thinkingText,
          agentActivity: activity,
          done: true,
          design: latestDesign,
          provider: latestProvider,
          durationSec: elapsedSeconds(),
          summary,
        }];
        const nextVersions = [...previousVersions.slice(0, previousVersion + 1), {
          html,
          design: latestDesign || previousDesign,
          provider: latestProvider,
          requests: [...requests, trimmed],
        }];
        const nextIndex = nextVersions.length - 1;
        if (publish) {
          setTurns(nextTurns);
          setVersions(nextVersions);
          setVersionIndex(nextIndex);
        }
        persistWork(nextVersions, nextIndex, nextTurns, modelId);
      };

      const skippedReviewActivity = () => ({
        ...agentActivity,
        review: { status: 'done', detail: 'Code checks passed. Kept the validated preview.' },
        respond: { status: 'done', detail: 'Saved the preview and build summary.' },
      });

      try {
        const res = await fetch('/api/generate/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: modelId,
            history: recentRequests(requests),
            currentHtml: existingHtml || undefined,
            resumeDraft: resume?.html,
            prompt: trimmed,
          }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error(`Request failed (${res.status})`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let receivedDelta = Boolean(resume?.html);

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (abortRef.current !== controller) return;
          controller.signal.throwIfAborted();
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop();

          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith('data:')) continue;
            const payload = t.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            let event;
            try {
              event = JSON.parse(payload);
            } catch {
              continue;
            }

            if (event.type === 'agent') {
              const activity = { ...agentActivity, [event.agent]: event };
              agentActivity = activity;
              updateTurn((turn) => ({ ...turn, agentActivity: activity }));
            } else if (event.type === 'provider_try') {
              setTryingProvider(event.provider || '');
            } else if (event.type === 'thinking_delta') {
              thinkingText += event.text || '';
              updateTurn((turn) => ({ ...turn, thinkingText }));
            } else if (event.type === 'design') {
              latestDesign = event.design;
              if (!existingHtml) {
                setActiveDesign(event.design);
                setContextChip(event.design.brandName || '');
                setSelectedBoard('design');
                fitBoards(['design']);
              }
              updateTurn((turn) => ({
                ...turn,
                design: event.design,
                provider: event.provider || turn.provider,
              }));
            } else if (event.type === 'meta') {
              if (!existingHtml && typeof event.resumeFrom === 'number' && receivedDelta) {
                if (codeTimer !== null) clearTimeout(codeTimer);
                codeTimer = null;
                const resumeFrom = event.resumeFrom || 0;
                receivedDelta = false;
                raw = raw.slice(0, resumeFrom);
                setDisplayedCode(cleanLiveHtml(raw));
              }
              latestProvider = event.provider;
              setUsedProvider(latestProvider);
              setTryingProvider('');
              setCodingStarted(true);
              if (!existingHtml && !event.resumeFrom) {
                setSelectedBoard('code');
                fitBoards(['design', 'code']);
              }
              updateTurn((turn) => ({ ...turn, provider: event.provider }));
            } else if (event.type === 'error') {
              await reader.cancel().catch(() => {});
              throw new Error(event.message || 'Generation failed');
            } else if (event.type === 'design_review') {
              updateTurn((turn) => ({ ...turn, reviewingDesign: true }));
            } else if (event.type === 'preview_ready' && typeof event.html === 'string') {
              validatedHtml = event.html;
              validatedSummary = event.summary || 'Website ready. Code checks passed.';
              if (codeTimer !== null) clearTimeout(codeTimer);
              codeTimer = null;
              showPreview(validatedHtml, true);
              setPhase('reviewing');
              reviewTimer = setTimeout(() => controller.abort(), 15000);
              saveResult(validatedHtml, validatedSummary, skippedReviewActivity(), false);
            } else if (event.type === 'done') {
              clearTimeout(reviewTimer);
              if (typeof event.html === 'string') reviewedHtml = event.html;
              if (typeof event.summary === 'string') responseSummary = event.summary;
              completed = !existingHtml || event.mode === 'edit';
            } else if (event.type === 'delta') {
              if (!receivedDelta && !existingHtml) {
                receivedDelta = true;
                setPhase('streaming');
                setCodingStarted(true);
              }
              raw += event.text;
              if (!existingHtml) {
                if (Date.now() - lastDraftSave >= 650) checkpointDraft();
                scheduleCode();
              }
            }
          }
        }

        if (abortRef.current !== controller) return;
        controller.signal.throwIfAborted();
        if (codeTimer) clearTimeout(codeTimer);
        const finalHtml = reviewedHtml ?? validatedHtml ?? (existingHtml ? raw : cleanLiveHtml(raw));
        if (!completed || !/^(?:<!doctype html\b|<html\b)/i.test(finalHtml.trimStart()) || !/<\/html>\s*$/i.test(finalHtml)) {
          const interrupted = !existingHtml && /<!doctype html\b|<html\b/i.test(raw);
          throw new Error(interrupted
            ? 'The connection ended before code checks finished. Resume to continue or repair this draft.'
            : 'Generation ended before a complete page was received.');
        }

        if (existingHtml && finalHtml === existingHtml) {
          throw new Error('The edit left the current page unchanged.');
        }
        showPreview(finalHtml, !validatedHtml);
        if (existingHtml) {
          setPreviewRefreshKey((key) => key + 1);
          fitBoards(['code', 'preview']);
        }
        setPhase('ready');
        const summary = responseSummary || (existingHtml ? 'Updated the current website.' : latestDesign?.thoughtSummary || '');
        saveResult(finalHtml, summary, agentActivity, true);
        clearDraft();
      } catch (err) {
        if (abortRef.current !== controller) return;
        if (validatedHtml) {
          showPreview(validatedHtml, false);
          setPhase('ready');
          saveResult(validatedHtml, validatedSummary, skippedReviewActivity(), true);
          clearDraft();
          return;
        }
        const draft = checkpointDraft();
        if (draft) setPausedDraft(draft);
        setActiveDesign(previousDesign || draft?.design || null);
        setContextChip(previousDesign?.brandName || draft?.design?.brandName || '');
        const retainedCode = existingHtml || cleanLiveHtml(raw);
        setDisplayedCode(retainedCode);
        setCodingStarted(Boolean(retainedCode));
        setUsedProvider(previousProvider);
        setComposerText((draft) => draft || trimmed);
        setPhase(existingHtml ? 'ready' : 'error');
        updateTurn((turn) => ({
          ...turn,
          done: true,
          durationSec: elapsedSeconds(),
          error: controller.signal.aborted ? 'Generation stopped.' : err.message || 'Generation failed',
        }));
      } finally {
        window.removeEventListener('pagehide', checkpointDraft);
        if (flushDraftRef.current === checkpointDraft) flushDraftRef.current = null;
        clearTimeout(reviewTimer);
        if (codeTimer) clearTimeout(codeTimer);
        if (abortRef.current === controller) {
          abortRef.current = null;
          setTryingProvider('');
        }
      }
    },
    [fitBoards, id, owner, persistWork],
  );

  useEffect(() => {
    if (!initialPrompt || startedPromptRef.current) return;
    const timer = setTimeout(() => {
      startedPromptRef.current = true;
      runGeneration(initialPrompt, initialModel);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialPrompt, initialModel, runGeneration]);

  useEffect(() => {
    try {
      localStorage.setItem(canvasKey, JSON.stringify({ boardLayout, selectedBoard, pan, zoom }));
    } catch {
      return;
    }
  }, [canvasKey, boardLayout, selectedBoard, pan, zoom]);

  useEffect(() => () => {
    flushDraftRef.current?.();
    const controller = abortRef.current;
    abortRef.current = null;
    controller?.abort();
    saveRevision.current++;
  }, []);

  useEffect(() => {
    if (phase === 'streaming' && codePreRef.current) {
      codePreRef.current.scrollTop = codePreRef.current.scrollHeight;
    }
  }, [displayedCode, phase]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, phase]);

  const highlightedCode = useMemo(() => {
    if (!displayedCode) return '';
    try {
      return Prism.highlight(displayedCode, Prism.languages.html, 'html');
    } catch {
      return Prism.util.encode(displayedCode);
    }
  }, [displayedCode]);

  const previewHtml = useMemo(() => buildPreviewHtml(fullCode), [fullCode]);

  const handleSend = (overridePrompt, startOver = false) => {
    const input = (typeof overridePrompt === 'string' ? overridePrompt : composerText).trim();
    if (!input || abortRef.current) return;
    const restartCommand = /^(?:please\s+)?(?:start over|restart|start again|start from scratch|phir se start kar(?:o)?)[.!]?$/i.test(input);
    const fresh = startOver || restartCommand;
    const resume = pausedDraft && !fresh ? pausedDraft : null;
    const sameRequest = resume && input === resume.prompt;
    const continueCommand = /^(?:please\s+)?(?:resume|retry|continue|keep going)[.!]?$/i.test(input);
    const text = fresh && pausedDraft && restartCommand ? pausedDraft.prompt
      : resume && !sameRequest && !continueCommand ? resume.prompt + '\n\nAdditional instruction: ' + input
      : resume?.prompt || input;
    if (fresh && pausedDraft) {
      removeDraft(owner, id);
      setPausedDraft(null);
    }
    if (typeof overridePrompt !== 'string' || pausedDraft) setComposerText('');
    runGeneration(text, selectedModel, {
      html: fullCode,
      requests: versions[versionIndex]?.requests || [],
      versions,
      turns,
      design: activeDesign,
      provider: usedProvider,
      versionIndex,
      resume,
    });
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const restoreVersion = (index) => {
    if (abortRef.current || index < 0 || index >= versions.length) return;
    const snap = versions[index];
    setVersionIndex(index);
    setFullCode(snap.html);
    setDisplayedCode(snap.html);
    setPreviewReady(true);
    setCodingStarted(true);
    setActiveDesign(snap.design);
    setContextChip(snap.design?.brandName || '');
    setUsedProvider(snap.provider);
    persistWork(versions, index, turns, selectedModel);
  };

  const handleUndo = () => restoreVersion(versionIndex - 1);
  const handleRedo = () => restoreVersion(versionIndex + 1);

  const handleCanvasWheel = (e) => {
    if (resizeRef.current) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = canvasRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.09 : 0.91;
      const nextZoom = Math.min(Math.max(zoom * factor, 0.2), 1.8);
      const scaleChange = nextZoom / zoom;
      setPan((prev) => ({
        x: mx - (mx - prev.x) * scaleChange,
        y: my - (my - prev.y) * scaleChange,
      }));
      setZoom(Number(nextZoom.toFixed(2)));
    } else {
      setPan((prev) => ({
        x: prev.x - e.deltaX,
        y: prev.y - e.deltaY,
      }));
    }
  };

  const handleCanvasMouseDown = (e) => {
    const isMiddle = e.button === 1;
    const shouldPan =
      toolMode === 'pan' ||
      isMiddle ||
      spaceDownRef.current ||
      e.target === canvasRef.current ||
      e.target.dataset.canvasStage === 'true';
    if (!shouldPan) return;
    e.preventDefault();
    setIsPanning(true);
    dragActionRef.current = {
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const setBoardSize = (key, corner, origin, dx, dy) => {
    setBoardLayout((layout) => ({ ...layout, [key]: resizeBoard(origin || layout[key], corner, dx, dy) }));
  };

  const renderResizeHandles = (key) =>
    Object.entries(CORNERS).map(([corner, label]) => (
      <button
        key={corner}
        type="button"
        className={`ws-handle ws-handle--${corner}`}
        aria-label={`Resize ${BOARD_LABELS[key]} from ${label}`}
        onFocus={() => setSelectedBoard(key)}
        onPointerDown={(e) => {
          if (e.button !== 0 || resizeRef.current) return;
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          resizeRef.current = { pointerId: e.pointerId, origin: boardLayout[key], x: e.clientX, y: e.clientY, zoom };
          setSelectedBoard(key);
          setIsResizing(true);
        }}
        onPointerMove={(e) => {
          const resize = resizeRef.current;
          if (resize?.pointerId !== e.pointerId) return;
          setBoardSize(key, corner, resize.origin, (e.clientX - resize.x) / resize.zoom, (e.clientY - resize.y) / resize.zoom);
        }}
        onLostPointerCapture={(e) => {
          if (resizeRef.current?.pointerId !== e.pointerId) return;
          resizeRef.current = null;
          setIsResizing(false);
        }}
        onKeyDown={(e) => {
          const direction = RESIZE_KEYS[e.key];
          if (!direction) return;
          e.preventDefault();
          const step = e.shiftKey ? 40 : 10;
          setBoardSize(key, corner, null, direction[0] * step, direction[1] * step);
        }}
      />
    ));

  const startBoardDrag = (key, e) => {
    e.stopPropagation();
    setSelectedBoard(key);
    const board = boardLayout[key];
    dragActionRef.current = {
      type: 'board',
      key,
      startX: e.clientX,
      startY: e.clientY,
      originX: board.x,
      originY: board.y,
    };
  };

  useEffect(() => {
    const onMouseMove = (e) => {
      const action = dragActionRef.current;
      if (!action) return;
      if (action.type === 'pan') {
        const dx = e.clientX - action.startX;
        const dy = e.clientY - action.startY;
        setPan({ x: action.originX + dx, y: action.originY + dy });
      } else if (action.type === 'board') {
        const dx = (e.clientX - action.startX) / zoom;
        const dy = (e.clientY - action.startY) / zoom;
        setBoardLayout((prev) => ({
          ...prev,
          [action.key]: {
            ...prev[action.key],
            x: Math.round(action.originX + dx),
            y: Math.round(action.originY + dy),
          },
        }));
      }
    };
    const onMouseUp = () => {
      dragActionRef.current = null;
      setIsPanning(false);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [zoom]);

  const copyHtml = () => {
    if (!displayedCode) return;
    navigator.clipboard
      ?.writeText(displayedCode)
      .then(() => {
        setCodeCopied(true);
        setTimeout(() => setCodeCopied(false), 1500);
      })
      .catch(() => {});
  };

  const startNewProject = () => navigate('/workspace');

  const latestTurn = turns[turns.length - 1];
  const suggestions = latestTurn?.done && !latestTurn?.error && Array.isArray(activeDesign?.suggestions)
    ? activeDesign.suggestions
    : [];
  const lineCount = displayedCode ? displayedCode.split('\n').length : 0;
  const activeModelObj = models.find((m) => m.id === selectedModel) || models[0];
  const projectTitle = activeDesign?.brandName || work?.title || 'Sable Workspace';

  return (
    <div className="ws-root">
      <header className="ws-topbar">
        <div className="ws-topbar__left">
          <button
            type="button"
            className="ws-icon-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Workspace menu"
          >
            <Menu size={17} />
          </button>

          <span className="ws-topbar__title">{projectTitle}</span>
          {saveStatus && <span className="ws-save-status" role="status">{saveStatus}</span>}

          {menuOpen && (
            <div className="ws-menu-dropdown" onMouseLeave={() => setMenuOpen(false)}>
              <button type="button" className="ws-menu-item" onClick={() => navigate('/app')}>
                <Home size={14} /> Home
              </button>
              <button type="button" className="ws-menu-item" onClick={() => navigate('/works')}>
                <FolderOpen size={14} /> My Works
              </button>
              <button type="button" className="ws-menu-item" onClick={() => navigate('/github')}>
                <GitBranch size={14} /> GitHub Connect
              </button>
              <button
                type="button"
                className="ws-menu-item"
                onClick={() => {
                  fitBoards(visibleBoardKeys);
                  setMenuOpen(false);
                }}
              >
                <Maximize2 size={14} /> Fit Canvas
              </button>
              <button
                type="button"
                className="ws-menu-item"
                onClick={() => {
                  setBoardLayout(INITIAL_BOARDS);
                  setTimeout(() => fitBoards(visibleBoardKeys), 20);
                  setMenuOpen(false);
                }}
              >
                <RefreshCw size={14} /> Reset Board Layout
              </button>
            </div>
          )}
        </div>

        <div className="ws-topbar__right">
          <div className="ws-model-wrap">
            <button
              type="button"
              className="ws-top-btn"
              onClick={() => setModelMenuOpen((o) => !o)}
            >
              <span>{activeModelObj?.label}</span>
              <ChevronDown size={13} />
            </button>
            {modelMenuOpen && (
              <div className="ws-model-menu" onMouseLeave={() => setModelMenuOpen(false)}>
                {models.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`ws-model-option ${m.id === selectedModel ? 'is-active' : ''}`}
                    onClick={() => {
                      setSelectedModel(m.id);
                      setModelMenuOpen(false);
                    }}
                  >
                    <span>{m.label}</span>
                    {m.id === selectedModel && <Check size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="ws-top-btn"
            onClick={() => setExportOpen(true)}
            disabled={!fullCode}
          >
            <Download size={14} />
            <span>Export</span>
          </button>

          <button
            type="button"
            className="ws-top-btn"
            onClick={() => setPushOpen(true)}
            disabled={!fullCode}
            title="Push to GitHub"
            aria-label="Push to GitHub"
          >
            <GitBranch size={14} />
            <span>Push</span>
          </button>

          <button
            type="button"
            className="ws-top-btn"
            onClick={() => setShareOpen(true)}
            disabled={!fullCode}
          >
            <Share2 size={14} />
            <span>Share</span>
          </button>

          <button
            type="button"
            className="ws-avatar-btn"
            onClick={() => {
              if (authUser && supabase) {
                supabase.auth.signOut().then(() => setAuthUser(null));
              } else {
                setAuthOpen(true);
              }
            }}
            title={authUser ? `Signed in as ${authUser}` : 'Sign in'}
          >
            {authUser ? authUser.slice(0, 1).toUpperCase() : 'S'}
          </button>
        </div>
      </header>

      <div className="ws-main">
        <aside className="ws-sidebar">
          <div className="ws-sidebar__header">
            <div className="ws-chat-status-pill">
              <div
                className={`ws-chat-dots ${isGenerating ? 'is-active' : ''}`}
              >
                <span />
                <span />
                <span />
              </div>
              <span>
                {tryingProvider
                  ? tryingProvider
                  : usedProvider || (phase === 'idle' ? 'Sable' : 'Generating')}
              </span>
            </div>

            <button
              type="button"
              className="ws-icon-btn"
              onClick={startNewProject}
              title="New project"
              aria-label="New project"
            >
              <Sparkles size={15} />
            </button>
          </div>

          <div className="ws-chat-thread">
            {turns.map((turn) => {
              const isCollapsed = Boolean(collapsedThoughts[turn.id]);
              const hasAgentActivity = Boolean(Object.keys(turn.agentActivity || {}).length);
              return (
                <div key={turn.id} className="ws-turn">
                  <div className="ws-user-bubble">{turn.prompt}</div>

                  {(hasAgentActivity || turn.thinkingText || turn.startedAt || !turn.done) && (
                    <div className="ws-thinking-card">
                      <button
                        type="button"
                        className="ws-thinking-toggle"
                        aria-expanded={!isCollapsed}
                        onClick={() =>
                          setCollapsedThoughts((prev) => ({
                            ...prev,
                            [turn.id]: !prev[turn.id],
                          }))
                        }
                      >
                        <span className="ws-thinking-toggle__left">
                          <Lightbulb size={13} />
                          <span>
                            {hasAgentActivity
                              ? 'Agent activity'
                              : turn.editing
                                ? 'Editing the current page…'
                                : turn.done
                                  ? `Thought for ${turn.durationSec}s`
                                  : turn.reviewingDesign
                                    ? 'Reviewing the layout...'
                                    : turn.design
                                      ? 'Writing code...'
                                      : 'Preparing the design...'}
                          </span>
                        </span>
                        <span className="ws-thinking-toggle__right">
                          <ElapsedTime startedAt={turn.startedAt} durationSec={turn.durationSec} done={turn.done} />
                          {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </span>
                      </button>

                      {!isCollapsed && (hasAgentActivity
                        ? <AgentActivity activity={turn.agentActivity} stopped={Boolean(turn.error)} />
                        : turn.thinkingText && <div className="ws-thinking-stream">{turn.thinkingText}</div>)}
                    </div>
                  )}

                  {turn.summary && <div className="ws-ai-message">{turn.summary}</div>}

                  {turn.error && <div className="ws-ai-error">{turn.error}</div>}

                  {turn.done && !turn.error && (
                    <div className="ws-artifact-pill">
                      <span>{turn.editing ? 'Code and preview updated' : visibleBoardKeys.length + ' Boards + design system'}</span>
                      <button
                        type="button"
                        className="ws-artifact-pill__btn"
                        onClick={() => fitBoards(turn.editing ? ['code', 'preview'] : visibleBoardKeys)}
                      >
                        View
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {suggestions.length > 0 && (
              <div className="ws-suggestions">
                {suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="ws-suggestion-chip"
                    onClick={() => handleSend(item)}
                  >
                    <CornerDownRight size={12} />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            )}

            {pausedDraft && !isGenerating && (
              <div className="ws-artifact-pill">
                <span>{pausedDraft.inMemory ? 'Draft ready to resume in this tab' : 'Draft saved on this device'}</span>
                <button type="button" className="ws-artifact-pill__btn" onClick={() => handleSend(pausedDraft.prompt)}>
                  Resume
                </button>
                <button type="button" className="ws-artifact-pill__btn" onClick={() => handleSend(pausedDraft.prompt, true)}>
                  Start over
                </button>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          <div className="ws-composer-wrap">
            <ElectricBorder color="#a5a7ff" borderRadius={16} thickness={1.1} chaos={0.32} spread={0.34} strands={2} speed={0.64}>
              <div className="ws-composer">
                {contextChip && (
                  <div className="ws-context-chip">
                    <Monitor size={12} />
                    <span>{contextChip}</span>
                    <button
                      type="button"
                      onClick={() => setContextChip('')}
                      aria-label="Remove context tag"
                    >
                      <X size={11} />
                    </button>
                  </div>
                )}

                <textarea
                  ref={composerRef}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={fullCode ? 'What would you like to change?' : 'What would you like to create?'}
                  rows={2}
                />

                <div className="ws-composer__footer">
                  <span className="ws-composer__meta">{activeModelObj?.label}</span>
                  {isGenerating ? (
                    <button
                      type="button"
                      className="ws-send-btn ws-send-btn--stop"
                      onClick={handleStop}
                      title={phase === 'reviewing' ? 'Skip layout review' : 'Stop generation'}
                    >
                      <Square size={12} fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ws-send-btn"
                      onClick={() => handleSend()}
                      disabled={!composerText.trim()}
                      title="Send prompt"
                    >
                      <ArrowUp size={15} />
                    </button>
                  )}
                </div>
              </div>
            </ElectricBorder>
          </div>
        </aside>

        <main
          ref={canvasRef}
          className={`ws-canvas ${isResizing ? 'is-resizing' : ''} ${isPanning ? 'is-panning' : ''} ${toolMode === 'select' ? 'is-select-mode' : ''}`}
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(255, 255, 255, 0.16) 1px, transparent 1px)',
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
          onWheel={handleCanvasWheel}
          onMouseDown={handleCanvasMouseDown}
        >
          <div
            className="ws-canvas-stage"
            data-canvas-stage="true"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              '--ws-zoom': zoom,
            }}
          >
            {activeDesign && (
              <section
                className={`ws-board ${selectedBoard === 'design' ? 'is-selected' : ''}`}
                style={{
                  left: boardLayout.design.x,
                  top: boardLayout.design.y,
                  width: boardLayout.design.width,
                  height: boardLayout.design.height,
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setSelectedBoard('design');
                }}
              >
                <div
                  className="ws-board__header"
                  onMouseDown={(e) => startBoardDrag('design', e)}
                >
                  <span className="ws-board__title-badge">
                    {activeDesign.brandName} — Design System
                  </span>
                  <div className="ws-board__header-actions">
                    <button
                      type="button"
                      className="ws-board__mini-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        focusBoard('design');
                      }}
                    >
                      Focus
                    </button>
                  </div>
                </div>
                <div className="ws-board__frame">
                  {renderResizeHandles('design')}
                  <div className="ws-design-scroll">
                    <DesignSystemBoard design={activeDesign} />
                  </div>
                </div>
              </section>
            )}

            {(codingStarted || displayedCode) && (
              <section
                className={`ws-board ${selectedBoard === 'code' ? 'is-selected' : ''}`}
                style={{
                  left: boardLayout.code.x,
                  top: boardLayout.code.y,
                  width: boardLayout.code.width,
                  height: boardLayout.code.height,
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setSelectedBoard('code');
                }}
              >
                <div
                  className="ws-board__header"
                  onMouseDown={(e) => startBoardDrag('code', e)}
                >
                  <span className="ws-board__title-badge">Code</span>
                  <div className="ws-board__header-actions">
                    <button
                      type="button"
                      className="ws-board__mini-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyHtml();
                      }}
                    >
                      {codeCopied ? <Check size={11} /> : <Copy size={11} />}
                      <span>{codeCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <div className="ws-board__frame">
                  {renderResizeHandles('code')}
                  <div className="ws-code-shell">
                    <div className="ws-code-bar">
                      <div className="ws-code-bar__left">
                        <div className="ws-browser-dots">
                          <span style={{ background: '#ef4444' }} />
                          <span style={{ background: '#f59e0b' }} />
                          <span style={{ background: '#10b981' }} />
                        </div>
                        <Code2 size={13} color="#818cf8" />
                        <span>index.html</span>
                        {phase === 'streaming' && <span className="ws-live-tag">WRITING</span>}
                      </div>
                      <span style={{ fontSize: 11, color: '#71717a' }}>{lineCount} lines</span>
                    </div>

                    <pre ref={codePreRef} className="ws-code-pre">
                      <code
                        className="language-html"
                        dangerouslySetInnerHTML={{ __html: highlightedCode }}
                      />
                      {phase === 'streaming' && (
                        <span style={{ color: '#818cf8', marginLeft: 4 }}>▊</span>
                      )}
                    </pre>
                  </div>
                </div>
              </section>
            )}

            {previewReady && fullCode && (
              <section
                className={`ws-board ${selectedBoard === 'preview' ? 'is-selected' : ''}`}
                style={{
                  left: boardLayout.preview.x,
                  top: boardLayout.preview.y,
                  width: boardLayout.preview.width,
                  height: boardLayout.preview.height,
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setSelectedBoard('preview');
                }}
              >
                <div
                  className="ws-board__header"
                  onMouseDown={(e) => startBoardDrag('preview', e)}
                >
                  <span className="ws-board__title-badge">
                    {activeDesign?.brandName || 'Preview'}
                  </span>
                  <div className="ws-board__header-actions">
                    <button
                      type="button"
                      className={`ws-board__mini-btn ${previewDevice === 'desktop' ? 'is-active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewDevice('desktop');
                      }}
                    >
                      <Monitor size={12} />
                    </button>
                    <button
                      type="button"
                      className={`ws-board__mini-btn ${previewDevice === 'mobile' ? 'is-active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewDevice('mobile');
                      }}
                    >
                      <Smartphone size={12} />
                    </button>
                  </div>
                </div>

                <div className="ws-board__frame">
                  {renderResizeHandles('preview')}
                  {selectedBoard === 'preview' && (
                    <div className="ws-board-side-actions">
                      <button
                        type="button"
                        className="ws-tool-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          focusBoard('preview');
                        }}
                        title="Zoom to preview"
                      >
                        <Maximize2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="ws-tool-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewRefreshKey((k) => k + 1);
                        }}
                        title="Reload preview"
                      >
                        <RefreshCw size={14} />
                      </button>
                      <button
                        type="button"
                        className="ws-tool-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFullscreenOpen(true);
                        }}
                        title="Open fullscreen preview"
                      >
                        <ExternalLink size={14} />
                      </button>
                    </div>
                  )}

                  <div className="ws-preview-shell">
                    <div className="ws-browser-bar">
                      <div className="ws-browser-dots">
                        <span style={{ background: '#ef4444' }} />
                        <span style={{ background: '#f59e0b' }} />
                        <span style={{ background: '#10b981' }} />
                      </div>
                      <span className="ws-browser-url">
                        {(activeDesign?.brandName || 'preview').toLowerCase().replace(/\s+/g, '-')}.local
                      </span>
                      <span style={{ fontSize: 10.5, color: '#71717a' }}>
                        {(previewDevice === 'desktop' ? boardLayout.preview.width : Math.min(390, boardLayout.preview.width - 32))} px
                      </span>
                    </div>

                    <div
                      className={`ws-preview-viewport ${previewDevice === 'mobile' ? 'is-mobile' : ''}`}
                    >
                      <iframe
                        key={previewRefreshKey}
                        title="live-preview"
                        srcDoc={previewHtml}
                        sandbox="allow-scripts allow-forms allow-popups allow-modals"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>

          <div className="ws-tool-dock">
            <button
              type="button"
              className={`ws-tool-btn ${toolMode === 'select' ? 'is-active' : ''}`}
              onClick={() => setToolMode('select')}
              title="Select"
            >
              <MousePointer2 size={16} />
            </button>
            <button
              type="button"
              className={`ws-tool-btn ${toolMode === 'pan' ? 'is-active' : ''}`}
              onClick={() => setToolMode('pan')}
              title="Pan"
            >
              <Hand size={16} />
            </button>
            <button
              type="button"
              className="ws-tool-btn"
              onClick={() => composerRef.current?.focus()}
              title="Prompt"
            >
              <Type size={16} />
            </button>
            <button
              type="button"
              className="ws-tool-btn"
              onClick={() => focusBoard('code')}
              title="Focus Code"
            >
              <Code2 size={16} />
            </button>
          </div>

          <div className="ws-bottom-controls">
            <div className="ws-control-pill">
              <button
                type="button"
                className="ws-ctrl-btn"
                onClick={handleUndo}
                disabled={versionIndex <= 0}
                title="Previous version"
              >
                <Undo2 size={14} />
              </button>
              <button
                type="button"
                className="ws-ctrl-btn"
                onClick={handleRedo}
                disabled={versionIndex >= versions.length - 1}
                title="Next version"
              >
                <Redo2 size={14} />
              </button>
            </div>

            <div className="ws-control-pill">
              <button
                type="button"
                className="ws-ctrl-btn"
                onClick={() => setZoom((z) => Number(Math.max(z - 0.1, 0.2).toFixed(2)))}
                title="Zoom out"
              >
                <Minus size={13} />
              </button>
              <span className="ws-zoom-label">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="ws-ctrl-btn"
                onClick={() => setZoom((z) => Number(Math.min(z + 0.1, 1.8).toFixed(2)))}
                title="Zoom in"
              >
                <Plus size={13} />
              </button>
              <button
                type="button"
                className="ws-ctrl-btn"
                onClick={() => fitBoards(visibleBoardKeys)}
                title="Fit boards"
              >
                Fit
              </button>
            </div>

            <div className="ws-control-pill">
              <button
                type="button"
                className="ws-ctrl-btn"
                onClick={() => setHelpOpen((o) => !o)}
                title="Shortcuts"
              >
                <HelpCircle size={14} />
              </button>
            </div>
          </div>

          {helpOpen && (
            <div className="ws-help-popover">
              <strong>Controls</strong>
              <span>Drag background or hold Space to pan</span>
              <span>Ctrl/Cmd + Scroll to zoom</span>
              <span>Drag board header to move</span>
              <span>Click any swatch to copy hex</span>
            </div>
          )}
        </main>
      </div>

      {exportOpen && (
        <ExportModal
          title={projectTitle}
          html={fullCode}
          design={activeDesign}
          onClose={() => setExportOpen(false)}
        />
      )}

      {pushOpen && (
        <GithubPushModal title={projectTitle} html={fullCode} onClose={() => setPushOpen(false)} />
      )}

      {shareOpen && (
        <ShareModal
          title={projectTitle}
          html={fullCode}
          onClose={() => setShareOpen(false)}
        />
      )}

      {fullscreenOpen && (
        <FullscreenPreviewModal
          title={projectTitle}
          previewHtml={previewHtml}
          onClose={() => setFullscreenOpen(false)}
        />
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
