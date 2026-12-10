// Co-op (decision 73d): two of you on one board. Like the race, a realtime channel per room (presence + broadcast, no
// tables). The host's phone keeps the official list of moves: the guest asks for each move, the host checks it and
// sends the whole list back, and both boards are the same list replayed — so they can never disagree.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { getCloud } from '../state/cloud';
import { type Act, type Dir, duoMove, duoStart, levelById, load, replay } from './engine';

export type Coop = {
  room: string; level: string; host: string; round: number; playing: boolean;
  acts: Act[];
  players: { id: string; name: string; seat: 0 | 1; left?: boolean }[];
  status: 'joining' | 'ready' | 'closed' | 'full' | 'error';
  react: { id: string; k: number; at: number } | null; // the newest quick reaction (who, which, when)
};
type Presence = { id: string; name: string; host: boolean; at: number };
type Msg =
  | { t: 'log'; round: number; level: string; playing: boolean; acts: string }
  | { t: 'act'; d: Dir } | { t: 'undo' } | { t: 'restart' } | { t: 'hello' } | { t: 'react'; id: string; k: number };

// a move list travels as a string: the host's moves as u d l r, the guest's as U D L R
const encode = (acts: Act[]) => acts.map((a) => (a.who ? a.d.toUpperCase() : a.d)).join('');
const decode = (s: string): Act[] => [...s].map((c) => ({ who: c === c.toUpperCase() ? 1 : 0, d: c.toLowerCase() as Dir }));

export function joinCoop(room: string, level: string, host: boolean, on: (c: Coop) => void) {
  const c = getCloud();
  const me = c.me!, myName = c.members.find((m) => m.user_id === me)?.name ?? 'You';
  let st: Coop = { room, level, host: host ? me : '', round: 0, playing: false, acts: [], players: [], status: 'joining', react: null };
  let seen: Presence[] = [];
  let ch: RealtimeChannel | null = null;
  const joinedAt = Date.now();
  const send = (m: Msg) => void ch?.send({ type: 'broadcast', event: 'm', payload: m });
  const publish = () => on(st);
  const share = () => send({ t: 'log', round: st.round, level: st.level, playing: st.playing, acts: encode(st.acts) });
  // the host checks a move against the board as it stands
  const apply = (a: Act) => {
    const p = levelById(st.level);
    if (!p) return;
    const { board, state } = load(p);
    const now = replay(board, duoStart(board, state), st.acts);
    if (!duoMove(board, now, a)) return;
    st = { ...st, acts: [...st.acts, a] }; share(); publish();
  };

  if (!supabase || !c.circle) { st = { ...st, status: 'error' }; publish(); return { leave() {}, move() {}, undo() {}, restart() {}, start() {}, setLevel() {}, react() {} }; }
  ch = supabase.channel(`wrap-coop-${c.circle}-${room}`, { config: { broadcast: { self: false }, presence: { key: me } } });
  ch.on('presence', { event: 'sync' }, () => {
    seen = Object.values(ch!.presenceState<Presence>()).map((l) => l[0]).filter(Boolean).sort((a, b) => a.at - b.at);
    const h = seen.find((p) => p.host);
    const guest = seen.find((p) => !p.host);
    if (!host) {
      if (h) {
        st = { ...st, host: h.id };
        if (st.status === 'joining') st = { ...st, status: guest && guest.id !== me ? 'full' : 'ready' };
        if (st.status === 'ready') send({ t: 'hello' });
      } else if (st.status === 'ready' || Date.now() - joinedAt > 3000) st = { ...st, status: 'closed' }; // the host left
    }
    const players: Coop['players'] = [];
    if (h) players.push({ id: h.id, name: h.name, seat: 0 });
    if (guest) players.push({ id: guest.id, name: guest.name, seat: 1 });
    st = { ...st, players };
    publish();
  });
  ch.on('broadcast', { event: 'm' }, ({ payload }: { payload: Msg }) => {
    if (payload.t === 'react') { st = { ...st, react: { id: payload.id, k: payload.k, at: Date.now() } }; publish(); return; }
    if (host) {
      if (payload.t === 'hello') share();
      else if (payload.t === 'act' && st.playing) apply({ who: 1, d: payload.d });
      else if (payload.t === 'undo' && st.playing) { st = { ...st, acts: st.acts.slice(0, -1) }; share(); publish(); }
      else if (payload.t === 'restart' && st.playing) { st = { ...st, acts: [] }; share(); publish(); }
    } else if (payload.t === 'log') {
      st = { ...st, round: payload.round, level: payload.level, playing: payload.playing, acts: decode(payload.acts) };
      publish();
    }
  });
  ch.subscribe(async (s) => {
    if (s === 'SUBSCRIBED') {
      await ch?.track({ id: me, name: myName, host, at: joinedAt } satisfies Presence);
      if (host) { st = { ...st, status: 'ready' }; publish(); }
      else setTimeout(() => { if (st.status === 'joining') { st = { ...st, status: 'closed' }; publish(); } }, 4000);
    } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { st = { ...st, status: 'error' }; publish(); }
  });

  return {
    /** My move (the host's are checked here, the guest's by the host). */
    move(d: Dir) { if (host) apply({ who: 0, d }); else send({ t: 'act', d }); },
    /** Undo the last move, whoever made it. */
    undo() { if (host) { st = { ...st, acts: st.acts.slice(0, -1) }; share(); publish(); } else send({ t: 'undo' }); },
    restart() { if (host) { st = { ...st, acts: [] }; share(); publish(); } else send({ t: 'restart' }); },
    /** A quick reaction (heart, star, ha ha, flower) that pops up on both screens. */
    react(k: number) { st = { ...st, react: { id: me, k, at: Date.now() } }; send({ t: 'react', id: me, k }); publish(); },
    /** Host: play a level together (also "next level"). */
    start(level?: string) { if (!host) return; st = { ...st, level: level ?? st.level, round: st.round + 1, playing: true, acts: [] }; share(); publish(); },
    /** Host: back to the room to pick another level. */
    setLevel(level: string) { if (!host) return; st = { ...st, level, playing: false, acts: [] }; share(); publish(); },
    leave() { if (ch) void supabase!.removeChannel(ch); ch = null; },
  };
}

const TAG = /\s*\[coop:(\w+):([\w-]+)\]\s*$/;
export const coopText = (room: string, level: { id: string; name: string }) => `🤝 Play Wrap It Up! with me: ${level.id} · ${level.name}! [coop:${room}:${level.id}]`;
export function readCoop(text: string): { room: string; level: string } | null {
  const m = TAG.exec(text);
  return m ? { room: m[1], level: m[2] } : null;
}
