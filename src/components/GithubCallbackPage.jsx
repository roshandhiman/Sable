import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { githubChannel } from '../lib/github';

export default function GithubCallbackPage() {
  const [result] = useState(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    return {
      type: 'sable-github',
      flow: params.get('flow') || '',
      connected: params.get('connected') === '1',
      error: params.get('error') || '',
    };
  });

  useEffect(() => {
    if (!result.flow) return undefined;
    window.opener?.postMessage(result, window.location.origin);
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(githubChannel(result.flow)) : null;
    channel?.postMessage(result);
    channel?.close();
    const timer = setTimeout(() => window.close(), 1200);
    return () => clearTimeout(timer);
  }, [result]);

  return (
    <main style={{ height: '100dvh', display: 'grid', placeContent: 'center', gap: '0.75rem', textAlign: 'center', padding: '1.5rem', color: 'white' }}>
      <h1>{result.connected ? 'GitHub connected' : 'GitHub authorization incomplete'}</h1>
      <p>{result.error || 'Return to Sable to continue.'}</p>
      <Link to="/github">Back to GitHub Connect</Link>
    </main>
  );
}
