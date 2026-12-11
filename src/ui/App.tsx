import { useEffect, useState } from 'preact/hooks';
import { emit } from '../game/bridge';
import type { Look } from '../avatar/catalog';
import { connect, ensureCircle, makeTransferCode, setAlerts, type Thread, useCloud } from '../state/cloud';
import { getGame, setGame, useGame } from '../state/game';
import { getOptions, type Options, saveOptions } from '../state/options';
import { getProfile, newProfile, saveProfile, useProfile } from '../state/profile';
import { CodeDialog } from './garden/Friends';
import { Garden } from './garden/Garden';
import { Meadow } from './meadow/Meadow';
import { Creator, type CreatorTab } from './screens/Creator';
import { applyTheme, themeOf } from './theme';
import { Entering } from './screens/Entering';
import { Loading } from './screens/Loading';
import { Name } from './screens/Name';
import { ChatBanner } from './shell/ChatBanner';
import { Home, type Tab as HomeTab } from './shell/Home';
import { Wrap } from './wrap/Wrap';
import { miniGame } from '../games/registry';
import { onOpenGameRoom, setPendingRoom } from '../games/invite';
import { onOpenWrap, type WrapStart } from '../wrap/nav';

// First run: Loading → Name → Avatar creator → "Opening your locket…" → home (decision 32, V2).
// Returning players: Loading → Tap to start → home. Home has Heartbeat · Chat · Games; the garden is a game (Play opens it,
// Back returns home). Your avatar (home, or the top bar) opens your profile: the creator in edit mode with a Me tab first.
type Screen = 'loading' | 'name' | 'creator' | 'entering' | 'home' | 'game' | 'wrap' | 'mini' | 'edit';

/** Development only: open a screen directly with ?screen=name|creator|entering|home|garden|wrap|mini (&id=<game> for a
 *  small game, &demo for a garden mid-game). */
function devScreen(): Screen | null {
  if (!import.meta.env.DEV) return null;
  const s = new URLSearchParams(location.search).get('screen');
  if ((s === 'garden' || s === 'home') && !getProfile()) saveProfile({ ...newProfile(), name: 'Mira' });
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
  if ((s === 'wrap' || s === 'mini') && !getProfile()) saveProfile({ ...newProfile(), name: 'Mira' });
  return s === 'garden' ? 'game' : s === 'wrap' || s === 'mini' ? s : s === 'name' || s === 'creator' || s === 'entering' || s === 'home' ? s : null;
}

const DEV_SCREEN = devScreen(); // once: it may set up a demo garden

export function App() {
  const profile = useProfile();
  const [screen, setScreen] = useState<Screen>(DEV_SCREEN ?? 'loading');
  const [draft, setDraft] = useState(() => ({ ...newProfile(), name: DEV_SCREEN ? 'Mira' : '' }));
  const [tab, setTab] = useState<CreatorTab>('hair');
  const [homeTab, setHomeTab] = useState<HomeTab>('heartbeat');
  const [editFrom, setEditFrom] = useState<Screen>('home');
  const [opts, setOpts] = useState<Options>(getOptions);
  const [note, setNote] = useState('');
  const [codeOpen, setCodeOpen] = useState(false);
  const game = useGame(), cloud = useCloud();
  const joined = cloud.members.find((m) => m.user_id === cloud.me)?.joined_at;
  const days = joined ? Math.max(1, Math.ceil((Date.now() - Date.parse(joined)) / 86_400_000)) : null;

  useEffect(() => { void connect(); }, []);
  // the hideout's colours follow the avatar, live while you're choosing (decision 93)
  useEffect(() => { applyTheme(themeOf(screen === 'creator' || screen === 'edit' ? draft.look : profile?.look ?? draft.look)); }, [screen, draft.look.body, profile]);
  useEffect(() => { emit('pause', screen !== 'game'); }, [screen]); // the garden only runs while you're in it
  const [wrapStart, setWrapStart] = useState<WrapStart>({});
  const [mini, setMini] = useState(() => new URLSearchParams(location.search).get('id') ?? '');
  useEffect(() => onOpenWrap((s) => { setWrapStart(s); setScreen('wrap'); }), []); // a challenge card in Chat opens the game
  useEffect(() => onOpenGameRoom((game, room) => { setPendingRoom({ game, room }); setMini(game); setScreen('home'); setTimeout(() => setScreen('mini'), 0); }), []); // a room card opens that game in its room
  // a chat to open: from the new-message banner, or a tapped notification (?open=chat:<thread>, or a message from the
  // service worker when the app is already open)
  const [openThread, setOpenThread] = useState<{ thread: Thread; n: number } | null>(null);
  const openChat = (thread: Thread) => { setHomeTab('chat'); setOpenThread((o) => ({ thread, n: (o?.n ?? 0) + 1 })); if (getProfile()) setScreen('home'); };
  useEffect(() => {
    const from = (where: unknown) => { if (typeof where === 'string' && where.startsWith('chat:')) openChat(where.slice(5)); };
    const q = new URLSearchParams(location.search).get('open');
    if (q) { from(q); history.replaceState(null, '', location.pathname); }
    const onMsg = (e: MessageEvent) => from(e.data?.open);
    navigator.serviceWorker?.addEventListener('message', onMsg);
    return () => navigator.serviceWorker?.removeEventListener('message', onMsg);
  }, []);
  const banner = <ChatBanner onOpen={openChat} />;

  const finish = () => {
    saveProfile({ name: draft.name.trim(), look: draft.look });
    void ensureCircle();
    setScreen('entering');
  };
  const startEdit = () => {
    if (!profile) return;
    setDraft({ name: profile.name, look: structuredClone(profile.look) });
    setOpts(getOptions());
    setNote('');
    setTab('me');
    setEditFrom(screen);
    setScreen('edit');
  };

  if (screen === 'game' && profile) return <><Garden onExit={() => setScreen('home')} />{banner}</>;
  if (screen === 'wrap' && profile) return <><Wrap start={wrapStart} onExit={() => setScreen('home')} />{banner}</>;
  const Mini = miniGame(mini)?.Game;
  if (screen === 'mini' && profile && Mini) return <><Mini onExit={() => setScreen('home')} />{banner}</>;
  if (screen === 'home' && profile) return <><Home tab={homeTab} onTab={setHomeTab} onEditLook={startEdit} onPlay={() => setScreen('game')} onWrap={() => { setWrapStart({}); setScreen('wrap'); }} onMini={(id) => { setMini(id); setScreen('mini'); }} openThread={openThread} />{banner}</>;
  return (
    // The meadow sits at the bottom of the upright screen with its sky colour above it.
    <div class="screen" style={{ background: '#c7e3f7' }}>
      <div style={{ position: 'absolute', left: 'calc(50% - 422px)', bottom: 0, width: '844px', height: '392px' }}><Meadow /></div>
      <div style={{ position: 'absolute', left: 'calc(50% - 422px)', bottom: 0, width: '844px', height: '392px', transform: 'translateX(-844px)' }}><Meadow /></div>
      <div style={{ position: 'absolute', left: 'calc(50% - 422px)', bottom: 0, width: '844px', height: '392px', transform: 'translateX(844px) scaleX(-1)' }}><Meadow /></div>
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0 }}>
        {screen === 'loading' && <Loading onStart={() => setScreen(getProfile() ? 'home' : 'name')} />}
        {screen === 'name' && <Name name={draft.name} onName={(name) => setDraft({ ...draft, name })} onNext={() => setScreen('creator')} onCode={() => setCodeOpen(true)} />}
        {screen === 'name' && codeOpen && <CodeDialog onClose={() => setCodeOpen(false)} onDone={() => { setCodeOpen(false); setScreen('home'); }} />}
        {(screen === 'creator' || screen === 'edit') && (
          <Creator
            name={screen === 'edit' ? profile?.name ?? '' : draft.name.trim()}
            look={draft.look}
            tab={tab}
            onTab={setTab}
            onLook={(look: Look) => setDraft({ ...draft, look })}
            editing={screen === 'edit'}
            onConfirm={screen === 'edit' ? () => {
              // A blank name falls back to the previous one (decision 54).
              saveProfile({ name: draft.name.trim() || profile!.name, look: draft.look });
              saveOptions(opts);
              setScreen(editFrom);
            } : finish}
            me={screen === 'edit' ? {
              draftName: draft.name, onName: (name) => setDraft({ ...draft, name }), options: opts, note,
              // Alerts take effect straight away: turning them on asks the phone for permission (it needs this tap).
              onOptions: async (o) => {
                setNote('');
                if (o.alerts !== opts.alerts) {
                  const msg = await setAlerts(o.alerts);
                  if (msg) { setNote(msg); o = { ...o, alerts: false }; }
                  saveOptions({ ...getOptions(), alerts: o.alerts });
                }
                setOpts(o);
              },
              onTransferCode: cloud.circle ? makeTransferCode : undefined,
              harvests: game.harvests, plots: game.unlocked.filter(Boolean).length, days,
            } : undefined}
            onCancel={() => setScreen(editFrom)}
          />
        )}
        {screen === 'entering' && <Entering name={draft.name.trim()} onDone={() => setScreen('home')} />}
      </div>
    </div>
  );
}
