import { gameName } from './pictures';
// The live Memory duel: two friends in the circle take turns on one board. Like Wrap It Up!'s co-op (src/wrap/coop.ts), no
// tables: a realtime channel per room carries who is there (presence) and the game (broadcast). The host's phone is the
// referee: it deals the deck, checks each flip the guest asks for and sends the whole board back, so both phones always
// show the same thing. A circle-wide channel lists the duels waiting for a second player.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'preact/hooks';
import { inviteTag } from '../invite';
import { supabase } from '../../lib/supabase';
import { getCloud } from '../../state/cloud';
import { deal, isSize, type SizeId } from './engine';

export type Seat = 0 | 1; // 0 is the host, 1 the guest
export type Board = {
  round: number; // 0 in the first waiting room, +1 per game
  phase: 'lobby' | 'playing' | 'over';
  size: SizeId;
  deck: string[]; // the picture on each card, in board order
  up: number[]; // cards turned over this turn (0–2)
  owner: number[]; // per card: -1 still in play, else the seat that found its pair
  turn: Seat;
  scores: [number, number]; // pairs found
  guest: string; // the guest's user id ('' until someone joins)
  seq: number; // bumps with every change
};
export type Player = { id: string; name: string; seat: Seat; here: boolean };
export type Duel = {
  room: string;
  status: 'joining' | 'ready' | 'closed' | 'full' | 'error';
  seat: Seat;
  players: Player[];
  board: Board;
  react: { id: string; k: number; at: number } | null; // the newest quick reaction (who, which, when)
};
type Presence = { id: string; name: string; host: boolean; at: number };
type Msg = { t: 'state'; b: Board } | { t: 'flip'; id: string; round: number; i: number } | { t: 'hello'; id: string } | { t: 'react'; id: string; k: number };

/** How long a missed pair stays face up before the turn passes. */
export const MISS_MS = 900;
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** A short room code that reads well in the chat (no 0/O or 1/I). */
export const newRoom = () => Array.from({ length: 4 }, () => CODE[Math.floor(Math.random() * CODE.length)]).join('');
export const cleanRoom = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
export const inviteText = (room: string) => `🎴 Duel me in ${gameName()}! Room ${room} ${inviteTag('memory', room)}`;

const emptyBoard = (size: SizeId): Board => ({ round: 0, phase: 'lobby', size, deck: [], up: [], owner: [], turn: 0, scores: [0, 0], guest: '', seq: 0 });

/** Whose move it is, with the rules the host applies to a flip (exported for the test). */
export function flipOn(b: Board, seat: Seat, i: number): Board | null {
  if (b.phase !== 'playing' || b.turn !== seat || b.up.length >= 2) return null;
  if (!(i >= 0 && i < b.deck.length) || b.owner[i] !== -1 || b.up.includes(i)) return null;
  const up = [...b.up, i];
  if (up.length < 2) return { ...b, up, seq: b.seq + 1 };
  const [a, c] = up;
  if (b.deck[a] !== b.deck[c]) return { ...b, up, seq: b.seq + 1 }; // a miss: shown, then the host passes the turn
  const owner = b.owner.map((o, k) => (k === a || k === c ? seat : o));
  const scores: [number, number] = [...b.scores];
  scores[seat]++;
  return { ...b, up: [], owner, scores, phase: owner.every((o) => o !== -1) ? 'over' : 'playing', seq: b.seq + 1 };
}

/** Joins (or, as host, opens) a duel room. Changes are pushed to `on`; call the returned functions to act. */
export function joinDuel(room: string, host: boolean, size: SizeId, on: (d: Duel) => void) {
  const c = getCloud();
  const me = c.me ?? 'me', myName = c.members.find((m) => m.user_id === me)?.name ?? 'You';
  let st: Duel = { room, status: 'joining', seat: host ? 0 : 1, players: [], board: emptyBoard(size), react: null };
  let seen: Presence[] = [];
  let ch: RealtimeChannel | null = null;
  let listed = false, missTimer = 0;
  const joinedAt = Date.now();
  const names = new Map<string, string>(); // remembers who played, for "… left the duel"
  const publish = () => on(st);
  const send = (m: Msg) => void ch?.send({ type: 'broadcast', event: 'm', payload: m });
  const share = () => send({ t: 'state', b: st.board });
  const setBoard = (b: Board) => { st = { ...st, board: b }; share(); publish(); list(); };
  const guestHere = () => !!st.board.guest && seen.some((p) => p.id === st.board.guest);
  // the host lists the room on the circle's channel while it waits for a second player
  const list = () => { if (host && listed) void lobby?.track({ room, host: myName, open: st.board.phase === 'lobby' && !guestHere(), at: joinedAt }); };

  const players = () => {
    const out: Player[] = [];
    const h = seen.find((p) => p.host);
    const hostId = host ? me : h?.id;
    if (hostId) out.push({ id: hostId, name: h?.name ?? names.get(hostId) ?? 'Host', seat: 0, here: !!h });
    const g = st.board.guest;
    if (g) out.push({ id: g, name: seen.find((p) => p.id === g)?.name ?? names.get(g) ?? c.members.find((m) => m.user_id === g)?.name ?? 'Friend', seat: 1, here: seen.some((p) => p.id === g) });
    return out;
  };

  // the referee: a flip from either seat
  const apply = (seat: Seat, i: number) => {
    const next = flipOn(st.board, seat, i);
    if (!next) return;
    setBoard(next);
    if (next.up.length === 2) {
      const round = next.round, seq = next.seq;
      clearTimeout(missTimer);
      missTimer = setTimeout(() => {
        const b = st.board;
        if (b.round !== round || b.seq !== seq) return;
        setBoard({ ...b, up: [], turn: (1 - b.turn) as Seat, seq: b.seq + 1 });
      }, MISS_MS) as unknown as number;
    }
  };

  if (!supabase || !c.circle || !c.me) { st = { ...st, status: 'error' }; publish(); return { flip() {}, start() {}, reopen() {}, setSize() {}, react() {}, leave() {} }; }
  ch = supabase.channel(`memory-${c.circle}-${room}`, { config: { broadcast: { self: false }, presence: { key: me } } });
  ch.on('presence', { event: 'sync' }, () => {
    seen = Object.values(ch!.presenceState<Presence>()).map((l) => l[0]).filter(Boolean).sort((a, b) => a.at - b.at);
    seen.forEach((p) => names.set(p.id, p.name));
    const h = seen.find((p) => p.host);
    if (host) {
      // in the waiting room the seat goes to the first friend to arrive (and frees up if they leave)
      const b = st.board;
      if (b.phase === 'lobby') {
        const g = b.guest && seen.some((p) => p.id === b.guest) ? b.guest : seen.find((p) => !p.host)?.id ?? '';
        if (g !== b.guest) { st = { ...st, board: { ...b, guest: g, seq: b.seq + 1 } }; share(); }
      }
    } else if (h) {
      if (st.status === 'joining') {
        const first = seen.find((p) => !p.host);
        st = { ...st, status: first && first.id !== me ? 'full' : 'ready' };
        if (st.status === 'ready') send({ t: 'hello', id: me });
      }
    } else if (st.status === 'ready' || Date.now() - joinedAt > 3000) st = { ...st, status: 'closed' }; // the host left
    st = { ...st, players: players() };
    publish(); list();
  });
  ch.on('broadcast', { event: 'm' }, ({ payload }: { payload: Msg }) => {
    if (payload.t === 'react') { st = { ...st, react: { id: payload.id, k: payload.k, at: Date.now() } }; publish(); return; }
    if (host) {
      if (payload.t === 'hello') share();
      else if (payload.t === 'flip' && payload.id === st.board.guest && payload.round === st.board.round) apply(1, payload.i);
    } else if (payload.t === 'state' && isSize(payload.b.size)) {
      const b = payload.b;
      if (b.guest && b.guest !== me && st.status !== 'full') st = { ...st, status: 'full' };
      if (b.seq < st.board.seq && b.round === st.board.round) return; // an older message arriving late
      st = { ...st, board: b };
      st = { ...st, players: players() };
      publish();
    }
  });
  ch.subscribe(async (s) => {
    if (s === 'SUBSCRIBED') {
      await ch?.track({ id: me, name: myName, host, at: joinedAt } satisfies Presence);
      if (host) { st = { ...st, status: 'ready', players: players() }; publish(); }
      else setTimeout(() => { if (st.status === 'joining') { st = { ...st, status: 'closed' }; publish(); } }, 4000);
    } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { st = { ...st, status: 'error' }; publish(); }
  });
  if (host) { listed = true; void openLobby().then(list); }

  return {
    /** Turn a card over (the host's flips are checked here, the guest's by the host). */
    flip(i: number) { if (host) apply(0, i); else send({ t: 'flip', id: me, round: st.board.round, i }); },
    /** Host: deal and play (also the rematch). The first game the host starts; after that it alternates. */
    start(sz?: SizeId) {
      if (!host || !guestHere()) return;
      clearTimeout(missTimer);
      const b = st.board, n = sz ?? b.size, round = b.round + 1;
      setBoard({ ...b, round, size: n, phase: 'playing', deck: deal(n), up: [], owner: Array(n).fill(-1), turn: (round % 2 ? 0 : 1) as Seat, scores: [0, 0], seq: b.seq + 1 });
    },
    /** Host: back to the waiting room (after a game whose guest left), so a friend can take the seat. */
    reopen() {
      if (!host) return;
      clearTimeout(missTimer);
      const b = st.board;
      setBoard({ ...b, phase: 'lobby', up: [], guest: guestHere() ? b.guest : seen.find((p) => !p.host)?.id ?? '', seq: b.seq + 1 });
      st = { ...st, players: players() }; publish();
    },
    /** A quick reaction (heart, star, ha ha, flower) that pops up on both screens. */
    react(k: number) { st = { ...st, react: { id: me, k, at: Date.now() } }; send({ t: 'react', id: me, k }); publish(); },
    /** Host: the board size, in the waiting room. */
    setSize(n: SizeId) { if (host && st.board.phase === 'lobby') setBoard({ ...st.board, size: n, seq: st.board.seq + 1 }); },
    leave() {
      clearTimeout(missTimer);
      if (ch) void supabase!.removeChannel(ch);
      ch = null;
      if (listed) { listed = false; void lobby?.untrack(); closeLobby(); }
    },
  };
}

// ---------- the circle's open duels: one shared channel per phone ----------
// (supabase-js hands back the same channel object for the same topic within one client, so the list and a host's listing
// must share it; it closes a moment after its last user, so moving from the list into a duel you host doesn't drop it.)
let lobby: RealtimeChannel | null = null, lobbyUsers = 0, lobbyReady: Promise<void> = Promise.resolve();
const lobbyListeners = new Set<() => void>();
function openLobby() {
  const c = getCloud();
  lobbyUsers++;
  if (!lobby && supabase && c.circle) {
    const ch = lobby = supabase.channel(`memory-lobby-${c.circle}`, { config: { presence: { key: c.me ?? 'me' } } });
    ch.on('presence', { event: 'sync' }, () => lobbyListeners.forEach((f) => f()));
    lobbyReady = new Promise((res) => ch.subscribe((s) => { if (s === 'SUBSCRIBED') res(); }));
  }
  return lobbyReady;
}
function closeLobby() {
  lobbyUsers--;
  setTimeout(() => { if (lobbyUsers <= 0 && lobby) { void supabase!.removeChannel(lobby); lobby = null; lobbyUsers = 0; } }, 1500);
}

export type OpenDuel = { room: string; host: string; at: number };
/** Reads the open duels now (for the test and the hook). */
export const openDuels = (): OpenDuel[] =>
  Object.values(lobby?.presenceState<OpenDuel & { open?: boolean }>() ?? {}).map((l) => l[0])
    .filter((r) => r?.room && r.open).map(({ room, host, at }) => ({ room, host, at })).sort((a, b) => b.at - a.at);
/** Watches the open duels; returns a function to stop. */
export function watchDuels(on: (list: OpenDuel[]) => void) {
  if (!supabase || !getCloud().circle) return () => {};
  const read = () => on(openDuels());
  lobbyListeners.add(read);
  void openLobby().then(read);
  return () => { lobbyListeners.delete(read); closeLobby(); };
}
/** Duels in the circle waiting for a second player (for the menu). */
export function useOpenDuels(): OpenDuel[] {
  const [list, setList] = useState<OpenDuel[]>([]);
  useEffect(() => watchDuels(setList), []);
  return list;
}
