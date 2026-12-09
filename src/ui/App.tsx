import { useEffect, useState } from 'preact/hooks';
import { checkServer } from '../lib/supabase';

type Server = 'checking' | 'online' | 'offline';

export function App() {
  const [server, setServer] = useState<Server>('checking');
  const [portrait, setPortrait] = useState(window.innerHeight > window.innerWidth);

  useEffect(() => {
    checkServer().then((ok) => setServer(ok ? 'online' : 'offline'));
    const onResize = () => setPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <>
      <div class="chip build-chip">
        <span>Locket · M0</span>
        <span class={`dot dot-${server}`} aria-hidden="true" />
        <span>{server === 'online' ? 'Server connected' : server === 'offline' ? 'Server offline' : 'Checking server…'}</span>
      </div>
      {portrait && (
        <div class="rotate" role="alert">
          <div class="panel">
            <strong>Turn your phone sideways</strong>
            <span>Locket plays in landscape.</span>
          </div>
        </div>
      )}
    </>
  );
}
