import { useEffect, useState } from 'preact/hooks';
import type { Look } from '../avatar/catalog';
import { checkServer } from '../lib/supabase';
import { getProfile, newProfile, saveProfile, useProfile } from '../state/profile';
import { Meadow } from './meadow/Meadow';
import { Creator, type CreatorTab } from './screens/Creator';
import { Entering } from './screens/Entering';
import { Loading } from './screens/Loading';
import { Name } from './screens/Name';

// First run: Loading → Name → Avatar creator → "Opening your locket…" → garden (decision 32).
// Returning players: Loading → Tap to start → garden.
type Screen = 'loading' | 'name' | 'creator' | 'entering' | 'garden';

/** Development only: open a screen directly with ?screen=name|creator|entering. */
function devScreen(): Screen | null {
  if (!import.meta.env.DEV) return null;
  const s = new URLSearchParams(location.search).get('screen');
  return s === 'name' || s === 'creator' || s === 'entering' ? s : null;
}

export function App() {
  const profile = useProfile();
  const [screen, setScreen] = useState<Screen>(devScreen() ?? 'loading');
  const [draft, setDraft] = useState(() => ({ ...newProfile(), name: devScreen() ? 'Mira' : '' }));
  const [tab, setTab] = useState<CreatorTab>('hair');
  const [portrait, setPortrait] = useState(window.innerHeight > window.innerWidth);

  useEffect(() => {
    const onResize = () => setPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const finish = () => {
    saveProfile({ name: draft.name.trim(), look: draft.look });
    setScreen('entering');
  };

  return (
    <>
      {screen !== 'garden' && (
        <div class="screen">
          <Meadow />
          {screen === 'loading' && <Loading onStart={() => setScreen(getProfile() ? 'garden' : 'name')} />}
          {screen === 'name' && <Name name={draft.name} onName={(name) => setDraft({ ...draft, name })} onNext={() => setScreen('creator')} />}
          {screen === 'creator' && (
            <Creator name={draft.name.trim()} look={draft.look} tab={tab} onTab={setTab} onLook={(look: Look) => setDraft({ ...draft, look })} onConfirm={finish} />
          )}
          {screen === 'entering' && <Entering name={draft.name.trim()} onDone={() => setScreen('garden')} />}
        </div>
      )}
      {screen === 'garden' && profile && <GardenOverlay name={profile.name} onStartOver={() => { setDraft(newProfile()); setTab('hair'); setScreen('name'); }} />}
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

/** M1 placeholder over the garden: a welcome, plus test tools until the real top bar arrives in M2. */
function GardenOverlay({ name, onStartOver }: { name: string; onStartOver: () => void }) {
  const [server, setServer] = useState<'checking' | 'online' | 'offline'>('checking');
  const [welcome, setWelcome] = useState(true);
  useEffect(() => {
    checkServer().then((ok) => setServer(ok ? 'online' : 'offline'));
    const t = setTimeout(() => setWelcome(false), 3500);
    return () => clearTimeout(t);
  }, []);
  return (
    <div class="screen" style={{ pointerEvents: 'none' }}>
      {welcome && (
        <div class="px-panel lk-pop-in" role="status" style={{ position: 'absolute', left: '272px', top: '24px', width: '300px', padding: '10px 16px 14px', boxSizing: 'border-box', textAlign: 'center', fontSize: '16px', fontWeight: 700 }}>
          Welcome to your garden, {name}!
        </div>
      )}
      <div class="chip test-chip" style={{ pointerEvents: 'auto' }}>
        <span>M1 test</span>
        <span class={`dot dot-${server}`} aria-hidden="true" />
        <button type="button" class="link-btn" onClick={onStartOver}>Start over</button>
      </div>
    </div>
  );
}
