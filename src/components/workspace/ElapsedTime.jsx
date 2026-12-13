import { useEffect, useState } from 'react';

export default function ElapsedTime({ startedAt, durationSec, done }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (done || !startedAt) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [done, startedAt]);

  const seconds = Math.max(0, Math.floor(done || !startedAt ? durationSec || 0 : (now - startedAt) / 1000));
  const elapsed = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');

  return <span className="ws-elapsed-time" role="timer" aria-label="Elapsed time" title="Hours, minutes, seconds">{elapsed}</span>;
}
