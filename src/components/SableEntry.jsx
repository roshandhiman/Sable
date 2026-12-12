import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import LandingPage from './LandingPage';
import ConstellationGrid from './ui/constellation-grid';
import './SableEntry.css';

export default function SableEntry() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [swiping, setSwiping] = useState(false);
  const dashboardRef = useRef(null);
  const focusDashboard = useRef(false);
  const landing = pathname === '/';
  const transitioning = landing && swiping;

  const enterDashboard = useCallback(() => {
    navigate('/app', { replace: true });
  }, [navigate]);

  useEffect(() => {
    if (!transitioning) return undefined;
    const timeout = setTimeout(enterDashboard, 900);
    return () => clearTimeout(timeout);
  }, [enterDashboard, transitioning]);

  useEffect(() => {
    if (landing || !focusDashboard.current) return;
    focusDashboard.current = false;
    dashboardRef.current?.focus({ preventScroll: true });
  }, [landing]);

  function startSwipe(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (transitioning) return;
    focusDashboard.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      enterDashboard();
    } else {
      setSwiping(true);
    }
  }

  return (
    <div className="sable-entry" data-swiping={transitioning || undefined}>
      {(!landing || transitioning) && (
        <div
          key="dashboard"
          className="sable-entry__panel sable-entry__dashboard"
          ref={dashboardRef}
          tabIndex={-1}
          inert={transitioning || undefined}
          onAnimationEnd={(event) => {
            if (transitioning && event.target === event.currentTarget) enterDashboard();
          }}
        >
          <ConstellationGrid />
        </div>
      )}
      {landing && (
        <div key="landing" className="sable-entry__panel sable-entry__landing" inert={transitioning || undefined}>
          <LandingPage onStart={startSwipe} />
        </div>
      )}
    </div>
  );
}
