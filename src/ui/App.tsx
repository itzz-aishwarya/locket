import { useEffect, useState } from 'preact/hooks';
import type { Look } from '../avatar/catalog';
import { connect, ensureCircle } from '../state/cloud';
import { getGame, setGame } from '../state/game';
import { getProfile, newProfile, saveProfile, useProfile } from '../state/profile';
import { Garden } from './garden/Garden';
import { Meadow } from './meadow/Meadow';
import { Creator, type CreatorTab } from './screens/Creator';
import { Entering } from './screens/Entering';
import { Loading } from './screens/Loading';
import { Name } from './screens/Name';

// First run: Loading → Name → Avatar creator → "Opening your locket…" → garden (decision 32).
// Returning players: Loading → Tap to start → garden. The avatar button in the garden opens the creator to edit your look.
type Screen = 'loading' | 'name' | 'creator' | 'entering' | 'garden' | 'edit';

/** Development only: open a screen directly with ?screen=name|creator|entering|garden. */
function devScreen(): Screen | null {
  if (!import.meta.env.DEV) return null;
  const s = new URLSearchParams(location.search).get('screen');
  if (s === 'garden' && !getProfile()) saveProfile({ ...newProfile(), name: 'Mira' });
  if (s === 'garden' && new URLSearchParams(location.search).has('demo')) {
    // A garden mid-game: coins, an unlocked third plot, crops at every stage, one thirsty and one with bugs.
    const now = Date.now(), g = getGame();
    setGame({
      ...g, coins: 1240, unlocked: g.unlocked.map((_, i) => i < 3), seeds: { strawberry: 2, rose: 1 }, bag: { strawberry: 9, rose: 6 },
      gift: { next: 1, last: new Date().toLocaleDateString('en-CA'), welcomed: true },
      plots: [
        { crop: 'rose', readyAt: now - 1000, need: null, asked: true, ask: 'bugs', bonus: true, wet: false },
        { crop: 'strawberry', readyAt: now + 25_000, need: 'water', asked: true, ask: 'water', bonus: false, wet: false },
        { crop: 'tomato', readyAt: now + 300_000, need: 'bugs', asked: true, ask: 'bugs', bonus: false, wet: false },
        ...g.plots.slice(3),
      ],
    });
  }
  return s === 'name' || s === 'creator' || s === 'entering' || s === 'garden' ? s : null;
}

export function App() {
  const profile = useProfile();
  const [screen, setScreen] = useState<Screen>(devScreen() ?? 'loading');
  const [draft, setDraft] = useState(() => ({ ...newProfile(), name: devScreen() ? 'Mira' : '' }));
  const [tab, setTab] = useState<CreatorTab>('hair');

  useEffect(() => { void connect(); }, []);

  const finish = () => {
    saveProfile({ name: draft.name.trim(), look: draft.look });
    void ensureCircle();
    setScreen('entering');
  };
  const startEdit = () => {
    if (!profile) return;
    setDraft({ name: profile.name, look: structuredClone(profile.look) });
    setTab('hair');
    setScreen('edit');
  };

  if (screen === 'garden' && profile) return <Garden onEditLook={startEdit} />;
  return (
    <div class="screen">
      <Meadow />
      {screen === 'loading' && <Loading onStart={() => setScreen(getProfile() ? 'garden' : 'name')} />}
      {screen === 'name' && <Name name={draft.name} onName={(name) => setDraft({ ...draft, name })} onNext={() => setScreen('creator')} />}
      {(screen === 'creator' || screen === 'edit') && (
        <Creator
          name={draft.name.trim()}
          look={draft.look}
          tab={tab}
          onTab={setTab}
          onLook={(look: Look) => setDraft({ ...draft, look })}
          editing={screen === 'edit'}
          onConfirm={screen === 'edit' ? () => { saveProfile({ name: profile!.name, look: draft.look }); setScreen('garden'); } : finish}
          onCancel={() => setScreen('garden')}
        />
      )}
      {screen === 'entering' && <Entering name={draft.name.trim()} onDone={() => setScreen('garden')} />}
    </div>
  );
}
