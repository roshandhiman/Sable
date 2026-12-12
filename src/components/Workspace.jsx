import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
import DesignSystemBoard from './workspace/DesignSystemBoard';
import { ExportModal, FullscreenPreviewModal, ShareModal } from './workspace/WorkspaceModals';
import { displayName, getSessionUser, saveWork, supabase } from '../lib/supabase';
import './Workspace.css';

const FALLBACK_MODELS = [
  { id: 'groq-gpt120b', label: 'GPT-OSS 120B (Groq)' },
  { id: 'groq-gpt20b', label: 'GPT-OSS 20B (Groq)' },
  { id: 'groq-qwen', label: 'Qwen 3 27B (Groq)' },
  { id: 'mistral-codestral', label: 'Codestral (Mistral)' },
  { id: 'mistral-7b', label: 'Mistral 7B (Mistral)' },
  { id: 'gemini-flash', label: 'Gemini Flash (Google)' },
  { id: 'openrouter-deepseek', label: 'DeepSeek V3 (OpenRouter)' },
  { id: 'openrouter-llama', label: 'Llama 3.3 70B (OpenRouter)' },
];

const INITIAL_BOARDS = {
  design: { x: 40, y: 40, width: 420 },
  code: { x: 500, y: 40, width: 540, height: 620 },
  preview: { x: 1080, y: 40, width: 720, height: 620 },
};

const cleanLiveHtml = (raw) =>
  String(raw || '')
    .replace(/^```(?:html)?\s*/i, '')
    .replace(/\s*```$/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[ \t])\/\/[^\r\n]*/gm, '$1')
    .trim();

export default function Workspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialState = location.state || {};

  const [models, setModels] = useState(FALLBACK_MODELS);
  const [selectedModel, setSelectedModel] = useState(initialState.model || 'groq-gpt120b');
  const [turns, setTurns] = useState([]);
  const [activeDesign, setActiveDesign] = useState(null);
  const [displayedCode, setDisplayedCode] = useState('');
  const [fullCode, setFullCode] = useState('');
  const [codingStarted, setCodingStarted] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [usedProvider, setUsedProvider] = useState('');
  const [tryingProvider, setTryingProvider] = useState('');
  const [phase, setPhase] = useState('idle');
  const [composerText, setComposerText] = useState('');
  const [contextChip, setContextChip] = useState('');
  const [versions, setVersions] = useState([]);
  const [versionIndex, setVersionIndex] = useState(-1);

  const [boardLayout, setBoardLayout] = useState(INITIAL_BOARDS);
  const [selectedBoard, setSelectedBoard] = useState('design');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);
  const [toolMode, setToolMode] = useState('select');
  const [zoom, setZoom] = useState(0.54);
  const [pan, setPan] = useState({ x: 32, y: 36 });
  const [isPanning, setIsPanning] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [collapsedThoughts, setCollapsedThoughts] = useState({});

  const canvasRef = useRef(null);
  const codePreRef = useRef(null);
  const chatEndRef = useRef(null);
  const composerRef = useRef(null);
  const abortRef = useRef(null);
  const startedPromptKeyRef = useRef('');
  const spaceDownRef = useRef(false);
  const dragActionRef = useRef(null);
  const boardLayoutRef = useRef(INITIAL_BOARDS);

  useEffect(() => {
    boardLayoutRef.current = boardLayout;
  }, [boardLayout]);

  useEffect(() => {
    fetch('/api/models')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length) {
          setModels(data);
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
    if (!activeDesign?.fonts) return;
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

  const runGeneration = useCallback(
    async (promptText, modelId, existingHtml, existingTurns) => {
      const trimmed = String(promptText || '').trim();
      if (!trimmed) return;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      const turnId = `turn-${Date.now()}`;
      const startedAt = Date.now();
      const newTurn = {
        id: turnId,
        prompt: trimmed,
        thinkingText: '',
        design: null,
        provider: '',
        summary: '',
        error: '',
        durationSec: 0,
        done: false,
      };

      setTurns((prev) => [...prev, newTurn]);
      setPhase('thinking');
      setUsedProvider('');
      setTryingProvider('');
      setDisplayedCode('');
      setCodingStarted(false);
      setPreviewReady(false);
      if (!existingHtml) {
        setActiveDesign(null);
        setFullCode('');
        setContextChip('');
      }

      const historyPayload = [];
      if (existingHtml && existingTurns.length > 0) {
        const lastTurn = existingTurns[existingTurns.length - 1];
        historyPayload.push({ role: 'user', content: lastTurn.prompt });
        historyPayload.push({
          role: 'assistant',
          content: `Current HTML:\n${existingHtml.slice(0, 18000)}`,
        });
      }

      const updateTurn = (updater) => {
        setTurns((prev) => prev.map((t) => (t.id === turnId ? updater(t) : t)));
      };

      let raw = '';
      let streamError = '';
      let codeTimer = null;
      let latestDesign = null;

      const flushCode = () => {
        codeTimer = null;
        setDisplayedCode(cleanLiveHtml(raw));
      };
      const scheduleCode = () => {
        if (codeTimer === null) codeTimer = setTimeout(flushCode, 80);
      };

      try {
        const res = await fetch('/api/generate/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: modelId,
            history: historyPayload,
            prompt: trimmed,
          }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error(`Request failed (${res.status})`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let receivedDelta = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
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

            if (event.type === 'provider_try') {
              setTryingProvider(event.provider || '');
            } else if (event.type === 'thinking_delta') {
              updateTurn((turn) => ({
                ...turn,
                thinkingText: turn.thinkingText + (event.text || ''),
              }));
            } else if (event.type === 'design') {
              latestDesign = event.design;
              setActiveDesign(event.design);
              setContextChip(event.design.brandName || '');
              setSelectedBoard('design');
              fitBoards(['design']);
              updateTurn((turn) => ({
                ...turn,
                design: event.design,
                provider: event.provider || turn.provider,
              }));
            } else if (event.type === 'meta') {
              setUsedProvider(event.provider);
              setTryingProvider('');
              setCodingStarted(true);
              setSelectedBoard('code');
              fitBoards(['design', 'code']);
              updateTurn((turn) => ({ ...turn, provider: event.provider }));
            } else if (event.type === 'error') {
              streamError = event.message;
            } else if (event.type === 'delta') {
              if (!receivedDelta) {
                receivedDelta = true;
                setPhase('streaming');
                setCodingStarted(true);
              }
              raw += event.text;
              scheduleCode();
            }
          }
        }

        if (codeTimer) clearTimeout(codeTimer);
        const finalHtml = cleanLiveHtml(raw);
        if (!finalHtml) {
          throw new Error(streamError || 'All AI providers failed to generate code');
        }

        setDisplayedCode(finalHtml);
        setFullCode(finalHtml);
        setPreviewReady(true);
        setPhase('ready');
        setSelectedBoard('preview');
        setTimeout(() => fitBoards(['design', 'code', 'preview']), 40);

        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        updateTurn((turn) => ({
          ...turn,
          done: true,
          durationSec,
          summary: latestDesign?.thoughtSummary || '',
        }));

        setVersions((prev) => {
          const next = [...prev, { html: finalHtml, design: latestDesign, prompt: trimmed }];
          setVersionIndex(next.length - 1);
          return next;
        });

        try {
          await saveWork(latestDesign?.brandName || trimmed, finalHtml);
        } catch {
          console.warn('Could not persist work');
        }
      } catch (err) {
        if (codeTimer) clearTimeout(codeTimer);
        if (err.name === 'AbortError') {
          setPhase('ready');
          updateTurn((turn) => ({ ...turn, done: true }));
          return;
        }
        setPhase('error');
        setTryingProvider('');
        updateTurn((turn) => ({
          ...turn,
          done: true,
          error: err.message || 'Generation failed',
        }));
      }
    },
    [fitBoards],
  );

  useEffect(() => {
    const promptVal = initialState.prompt;
    if (!promptVal) return;
    const key = `${promptVal}::${initialState.model || ''}`;
    if (startedPromptKeyRef.current === key) return;
    const timer = setTimeout(() => {
      startedPromptKeyRef.current = key;
      runGeneration(promptVal, initialState.model || 'groq-gpt120b', '', []);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialState.prompt, initialState.model, runGeneration]);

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
      return displayedCode;
    }
  }, [displayedCode]);

  const previewHtml = useMemo(() => {
    if (!fullCode) return '';
    const clickGuard = `
<script>
document.addEventListener('click', function(e) {
  var a = e.target.closest('a');
  if (!a) return;
  var href = a.getAttribute('href');
  if (!href || href === '#' || href === '/') {
    e.preventDefault();
    return;
  }
  if (href.startsWith('#')) {
    e.preventDefault();
    var el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  } else if (!href.startsWith('http') && !href.startsWith('mailto:')) {
    e.preventDefault();
  }
}, true);
</script>
</body>`;
    return fullCode.includes('</body>') ? fullCode.replace('</body>', clickGuard) : fullCode + clickGuard;
  }, [fullCode]);

  const handleSend = (overridePrompt) => {
    const text = typeof overridePrompt === 'string' ? overridePrompt : composerText;
    if (!text.trim() || phase === 'thinking' || phase === 'streaming') return;
    if (typeof overridePrompt !== 'string') setComposerText('');
    runGeneration(text, selectedModel, fullCode, turns);
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleUndo = () => {
    if (versionIndex <= 0) return;
    const prevIdx = versionIndex - 1;
    const snap = versions[prevIdx];
    setVersionIndex(prevIdx);
    setFullCode(snap.html);
    setDisplayedCode(snap.html);
    setPreviewReady(true);
    setCodingStarted(true);
    if (snap.design) setActiveDesign(snap.design);
  };

  const handleRedo = () => {
    if (versionIndex >= versions.length - 1) return;
    const nextIdx = versionIndex + 1;
    const snap = versions[nextIdx];
    setVersionIndex(nextIdx);
    setFullCode(snap.html);
    setDisplayedCode(snap.html);
    setPreviewReady(true);
    setCodingStarted(true);
    if (snap.design) setActiveDesign(snap.design);
  };

  const handleCanvasWheel = (e) => {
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

  const resetSession = () => {
    abortRef.current?.abort();
    setTurns([]);
    setActiveDesign(null);
    setDisplayedCode('');
    setFullCode('');
    setCodingStarted(false);
    setPreviewReady(false);
    setUsedProvider('');
    setTryingProvider('');
    setContextChip('');
    setPhase('idle');
    setVersions([]);
    setVersionIndex(-1);
    setBoardLayout(INITIAL_BOARDS);
  };

  const latestTurn = turns[turns.length - 1];
  const suggestions = latestTurn?.done && !latestTurn?.error && Array.isArray(activeDesign?.suggestions)
    ? activeDesign.suggestions
    : [];
  const lineCount = displayedCode ? displayedCode.split('\n').length : 0;
  const activeModelObj = models.find((m) => m.id === selectedModel) || models[0];
  const projectTitle = activeDesign?.brandName || 'Sable Workspace';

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

          {menuOpen && (
            <div className="ws-menu-dropdown" onMouseLeave={() => setMenuOpen(false)}>
              <button type="button" className="ws-menu-item" onClick={() => navigate('/')}>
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
                className={`ws-chat-dots ${phase === 'thinking' || phase === 'streaming' ? 'is-active' : ''}`}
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
              onClick={resetSession}
              title="New session"
              aria-label="New session"
            >
              <Sparkles size={15} />
            </button>
          </div>

          <div className="ws-chat-thread">
            {turns.map((turn) => {
              const isCollapsed = Boolean(collapsedThoughts[turn.id]);
              return (
                <div key={turn.id} className="ws-turn">
                  <div className="ws-user-bubble">{turn.prompt}</div>

                  {(turn.thinkingText || !turn.done) && (
                    <div className="ws-thinking-card">
                      <button
                        type="button"
                        className="ws-thinking-toggle"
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
                            {turn.done
                              ? `Thought for ${turn.durationSec}s`
                              : turn.design
                                ? 'Writing code...'
                                : 'Thinking about design...'}
                          </span>
                        </span>
                        {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                      </button>

                      {!isCollapsed && turn.thinkingText && (
                        <div className="ws-thinking-stream">{turn.thinkingText}</div>
                      )}
                    </div>
                  )}

                  {turn.summary && <div className="ws-ai-message">{turn.summary}</div>}

                  {turn.error && <div className="ws-ai-error">{turn.error}</div>}

                  {turn.done && !turn.error && (
                    <div className="ws-artifact-pill">
                      <span>{visibleBoardKeys.length} Boards + design system</span>
                      <button
                        type="button"
                        className="ws-artifact-pill__btn"
                        onClick={() => fitBoards(visibleBoardKeys)}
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

            <div ref={chatEndRef} />
          </div>

          <div className="ws-composer-wrap">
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
                placeholder="What would you like to change or create?"
                rows={2}
              />

              <div className="ws-composer__footer">
                <span className="ws-composer__meta">{activeModelObj?.label}</span>
                {phase === 'thinking' || phase === 'streaming' ? (
                  <button
                    type="button"
                    className="ws-send-btn ws-send-btn--stop"
                    onClick={handleStop}
                    title="Stop generation"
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
          </div>
        </aside>

        <main
          ref={canvasRef}
          className={`ws-canvas ${isPanning ? 'is-panning' : ''} ${toolMode === 'select' ? 'is-select-mode' : ''}`}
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
            }}
          >
            {activeDesign && (
              <section
                className={`ws-board ${selectedBoard === 'design' ? 'is-selected' : ''}`}
                style={{
                  left: boardLayout.design.x,
                  top: boardLayout.design.y,
                  width: boardLayout.design.width,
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
                  {selectedBoard === 'design' && (
                    <>
                      <span className="ws-handle ws-handle--tl" />
                      <span className="ws-handle ws-handle--tr" />
                      <span className="ws-handle ws-handle--bl" />
                      <span className="ws-handle ws-handle--br" />
                    </>
                  )}
                  <DesignSystemBoard design={activeDesign} />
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

                <div className="ws-board__frame" style={{ height: '100%' }}>
                  {selectedBoard === 'code' && (
                    <>
                      <span className="ws-handle ws-handle--tl" />
                      <span className="ws-handle ws-handle--tr" />
                      <span className="ws-handle ws-handle--bl" />
                      <span className="ws-handle ws-handle--br" />
                    </>
                  )}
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

                <div className="ws-board__frame" style={{ height: '100%' }}>
                  {selectedBoard === 'preview' && (
                    <>
                      <span className="ws-handle ws-handle--tl" />
                      <span className="ws-handle ws-handle--tr" />
                      <span className="ws-handle ws-handle--bl" />
                      <span className="ws-handle ws-handle--br" />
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
                    </>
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
                        {previewDevice === 'desktop' ? '1280 × 800' : '390 × 844'}
                      </span>
                    </div>

                    <div
                      className={`ws-preview-viewport ${previewDevice === 'mobile' ? 'is-mobile' : ''}`}
                    >
                      <iframe
                        key={previewRefreshKey}
                        title="live-preview"
                        srcDoc={previewHtml}
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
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
