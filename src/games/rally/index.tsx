// Sweet Rally: a cozy pseudo-3D kart race. Pick a kart (your own avatar drives it, seen from behind) and one of four candy
// tracks, then Practice against three computer racers or race your circle live (live.ts, Lobby.tsx). Three laps; gift boxes
// hold a heart boost, a bubble shield or a bow to drop; hold DRIFT through a bend for a mini-boost.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { useCloud } from '../../state/cloud';
import { takePendingRoom } from '../invite';
import { InvitePicker } from '../../ui/InvitePicker';
import { inviteText } from './live';
import { useProfile } from '../../state/profile';
import { BOTS, isKart, isTrack, type KartId, pickBots, type TrackId , defaultKart } from './data';
import { LiveScreen, LobbyView } from './Lobby';
import { newRoom, type OpenRoom, type Room, type RoomApi } from './live';
import { type Entrant, Race } from './Race';
import { Select } from './Select';
import { Shell } from './ui';

export { Poster } from './Poster';
export const META = { id: 'rally', name: 'Sweet Rally', boyName: 'Turbo Rally', tagline: 'Race cute karts on candy roads with your circle', boyTagline: 'Race rockets and monster trucks with your circle' };

type View = { v: 'menu' } | { v: 'solo'; n: number } | { v: 'live'; room: string; host: boolean };
const KART_KEY = 'locket.rally.kart', TRACK_KEY = 'locket.rally.track';
const saved = <T,>(key: string, ok: (v: unknown) => v is T, fallback: T): T => { try { const v = localStorage.getItem(key); return ok(v) ? v : fallback; } catch { return fallback; } };
const keep = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* ignore */ } };

/** The game, full screen; Back returns to the Games tab. */
export function Game({ onExit }: { onExit: () => void }) {
  const profile = useProfile();
  const cloud = useCloud();
  const [inviting, setInviting] = useState<string | null>(null); // the new room, while you pick who to invite
  const [view, setView] = useState<View>(() => { const room = takePendingRoom('rally'); return room ? { v: 'live', room, host: false } : { v: 'menu' }; }); // from a chat card: straight into the room
  const [kart, setKart] = useState<KartId>(() => saved(KART_KEY, isKart, defaultKart()));
  const [track, setTrack] = useState<TrackId>(() => saved(TRACK_KEY, isTrack, 'sakura'));
  const [toast, setToast] = useState('');
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const menu = () => setView({ v: 'menu' });
  const look = profile?.look;
  const me = cloud.me ?? 'me';

  let body;
  const demo = import.meta.env.DEV ? new URLSearchParams(location.search).get('demo') : null;
  if (demo === 'lobby' && view.v === 'menu') body = <DemoLobby me={me} look={look} onExit={onExit} />;
  else if (demo === 'live' && view.v === 'menu') body = <DemoLive me={me} look={look} onExit={onExit} />;
  else if (view.v === 'solo') {
    const seed = view.n * 7919 + 17;
    const bots = pickBots(3, [kart], seed);
    // you start at the back of the grid; the computer racers line up ahead
    const entrants: Entrant[] = [
      ...bots.map((b, i) => ({ id: `bot-${i}`, name: b.name, kart: b.kart, look: b.look, bot: b, local: true })),
      { id: me, name: 'You', kart, look: look ?? BOTS[0].look, bot: null, local: true },
    ];
    body = <Race key={view.n} setup={{ track, seed, entrants, meId: me, startAt: Date.now() + 3600 }} live={null}
      onExit={menu} onAgain={() => setView({ v: 'solo', n: view.n + 1 })} />;
  } else if (view.v === 'live') {
    body = <LiveScreen key={view.room} room={view.room} host={view.host} kart={kart} track={track} look={look} onExit={menu} say={say} />;
  } else {
    body = <Select look={look} kart={kart} track={track}
      onKart={(k) => { setKart(k); keep(KART_KEY, k); }} onTrack={(t) => { setTrack(t); keep(TRACK_KEY, t); }}
      onPractice={() => setView({ v: 'solo', n: Date.now() % 100000 })}
      onHost={() => setInviting(newRoom())}
      onJoin={(r: OpenRoom) => setView({ v: 'live', room: r.room, host: false })} onExit={onExit} />;
  }
  return (
    <Shell>
      {/* the screens fill the whole column, status bar area included (the race's sky runs under it) */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>{body}</div>
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
      {inviting && <InvitePicker title="Who do you race?" text={inviteText(inviting)} onClose={() => setInviting(null)} onSent={(who) => { say(who ? `Invite sent to ${who}!` : "Couldn't post the invite, but friends can still join from Games."); setView({ v: 'live', room: inviting, host: true }); }} />}
    </Shell>
  );
}

/** Development only (?demo=lobby): the lobby with made-up friends, to look at without a circle. */
function DemoLobby({ me, look, onExit }: { me: string; look?: Look; onExit: () => void }) {
  const players = [
    { id: me, name: 'Mira', kart: 'strawberry' as const, ready: true, host: true, here: true },
    { id: 'f1', name: 'Ana', kart: 'teacup' as const, ready: true, host: false, here: true },
    { id: 'f2', name: 'Bea', kart: 'cupcake' as const, ready: false, host: false, here: true },
  ];
  const room: Room = { room: 'DEMO', status: 'ready', host: me, hostHere: true, track: 'sakura', fill: true, phase: 'lobby', round: 0, startAt: 0, seed: 0, grid: [], players, finishes: {}, results: null, react: { id: 'f1', k: 0, at: Date.now() } };
  const noop = () => {};
  const api = { snaps: new Map(), onEvent: () => noop, setTrack: noop, setFill: noop, setKart: noop, setReady: noop, start: noop, sendState: noop, peel: noop, hit: noop, finish: noop, results: noop, react: noop, toLobby: noop, leave: noop } as unknown as RoomApi;
  const looks: Record<string, Look | undefined> = { [me]: look, f1: BOTS[2].look, f2: BOTS[1].look };
  return <LobbyView st={room} api={api} host me={me} lookOf={(id) => looks[id]} onExit={onExit} say={noop} />;
}

/** Development only (?demo=live): a live race as the host, with one made-up friend driving down the road (fed through the
 *  same snapshots the network fills) and a computer racer. */
function DemoLive({ me, look, onExit }: { me: string; look?: Look; onExit: () => void }) {
  const startAt = useMemo(() => Date.now() + 3600, []);
  const api = useMemo(() => {
    const noop = () => {};
    return { snaps: new Map(), onEvent: () => noop, sendState: noop, peel: noop, hit: noop, finish: noop, results: noop, toLobby: noop } as unknown as RoomApi;
  }, []);
  useEffect(() => {
    let d = -110;
    const t = setInterval(() => {
      const run = Date.now() > startAt;
      if (run) d += 92;
      api.snaps.set('f1', { d, x: Math.sin(d / 1500) * 200 - 175, v: run ? 736 : 0, f: 0, fx: 0, at: Date.now() });
    }, 125);
    return () => clearInterval(t);
  }, []);
  const room: Room = { room: 'DEMO', status: 'ready', host: me, hostHere: true, track: 'macaron', fill: true, phase: 'racing', round: 1, startAt, seed: 5, grid: [], players: [], finishes: {}, results: null, react: null };
  const entrants: Entrant[] = [
    { id: 'f1', name: 'Ana', kart: 'teacup', look: BOTS[2].look, bot: null, local: false },
    { id: 'bot-0', name: BOTS[1].name, kart: 'cupcake', look: BOTS[1].look, bot: { ...BOTS[1], kart: 'cupcake' }, local: true },
    { id: me, name: 'You', kart: 'strawberry', look: look ?? BOTS[0].look, bot: null, local: true },
  ];
  return <Race setup={{ track: 'macaron', seed: 5, entrants, meId: me, startAt }} live={{ api, room, host: true }} onExit={onExit} onAgain={onExit} />;
}
