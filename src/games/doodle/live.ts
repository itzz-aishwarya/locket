// Doodle Guess's live room (decision 99): up to six of the circle on one channel. Like the other live games there are
// no tables: presence says who is here, broadcast carries the game. The host's phone is the referee: it picks who
// draws, offers the drawer three words, keeps the clock, checks every guess and keeps the scores; the drawer's strokes
// go straight to everyone. The word rides in the shared state but the screens only show it to the drawer (and to
// everyone once the turn is over): a circle of friends, not a tournament.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'preact/hooks';
import { inviteTag } from '../invite';
import { supabase } from '../../lib/supabase';
import { getCloud } from '../../state/cloud';
import { matches, pickWords } from './words';

export const MAX_PLAYERS = 6, DRAW_MS = 75_000, BETWEEN_MS = 4000, PICK_MS = 20_000;
export const CANVAS_W = 64, CANVAS_H = 48;
export type Phase = 'lobby' | 'pick' | 'draw' | 'between' | 'over';
export type Board = {
  round: number; // 0 in the first waiting room, +1 per game
  phase: Phase;
  players: string[]; // ids, in the order they draw
  roundsEach: 1 | 2;
  turn: number; // 0-based turn within the game
  drawer: string;
  options: string[]; // the three words offered to the drawer (phase 'pick')
  word: string; // this turn's word ('' until picked); shown only to the drawer until the turn ends
  got: string[]; // who has guessed it this turn, in order
  scores: Record<string, number>;
  endsAt: number; // this phone's clock: when the current phase ends (0 = no clock)
  seq: number;
};
export type Guess = { id: string; text: string; right: boolean; turn: number; at: number };
export type Stroke = { cells: number[]; c: number };
export type Player = { id: string; name: string; here: boolean; host: boolean };
export type Room = {
  room: string;
  status: 'joining' | 'ready' | 'closed' | 'full' | 'error';
  host: boolean;
  players: Player[];
  board: Board;
  feed: Guess[]; // the newest guesses (last 30)
  react: { id: string; k: number; at: number } | null;
};
type Presence = { id: string; name: string; host: boolean; at: number };
type Msg =
  | { t: 'state'; b: Board; in: number }
  | { t: 'hello'; id: string }
  | { t: 'pick'; id: string; turn: number; word: string }
  | { t: 'guess'; id: string; turn: number; text: string }
  | { t: 'feed'; g: Guess }
  | { t: 'stroke'; turn: number; s: Stroke }
  | { t: 'clear'; turn: number }
  | { t: 'react'; id: string; k: number };

const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newRoom = () => Array.from({ length: 4 }, () => CODE[Math.floor(Math.random() * CODE.length)]).join('');
export const cleanRoom = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
export const inviteText = (room: string) => `✏️ Doodle Guess! Draw and guess with me, room ${room} ${inviteTag('doodle', room)}`;

const emptyBoard = (): Board => ({ round: 0, phase: 'lobby', players: [], roundsEach: 2, turn: 0, drawer: '', options: [], word: '', got: [], scores: {}, endsAt: 0, seq: 0 });
/** Points for a right guess: earlier guessers get more; the drawer gets 5 per guesser. */
export const guessPoints = (place: number) => Math.max(6, 16 - place * 3);
export const DRAWER_POINTS = 5;

/** Joins (or, as host, opens) a room. Changes are pushed to `on`; strokes arrive through `onStroke` (null = clear). */
export function joinRoom(room: string, host: boolean, on: (r: Room) => void, onStroke: (s: Stroke | null) => void) {
  const c = getCloud();
  const me = c.me ?? 'me', myName = c.members.find((m) => m.user_id === me)?.name ?? 'You';
  let st: Room = { room, status: 'joining', host, players: [], board: emptyBoard(), feed: [], react: null };
  let seen: Presence[] = [];
  let ch: RealtimeChannel | null = null;
  let listed = false, clock = 0;
  const joinedAt = Date.now();
  const names = new Map<string, string>();
  const used = new Set<string>();
  const publish = () => on(st);
  const send = (m: Msg) => void ch?.send({ type: 'broadcast', event: 'm', payload: m });
  const share = () => send({ t: 'state', b: st.board, in: st.board.endsAt ? st.board.endsAt - Date.now() : 0 });
  const setBoard = (b: Board) => { st = { ...st, board: b }; share(); publish(); list(); };
  const here = (id: string) => seen.some((p) => p.id === id);
  const list = () => { if (host && listed) void lobby?.track({ room, host: myName, open: st.board.phase === 'lobby' && st.board.players.length < MAX_PLAYERS, count: st.board.players.length, at: joinedAt }); };
  const players = (): Player[] => st.board.players.map((id) => ({ id, name: names.get(id) ?? c.members.find((m) => m.user_id === id)?.name ?? (id === me ? myName : 'Friend'), here: here(id), host: id === (host ? me : seen.find((p) => p.host)?.id) }));

  // ---------- the referee (host only) ----------
  const nextTurn = (b: Board): Board => {
    const total = b.players.length * b.roundsEach;
    let turn = b.turn + 1, tries = 0;
    while (turn < total && !here(b.players[turn % b.players.length]) && tries++ < total) turn++; // skip friends who left
    if (turn >= total) return { ...b, phase: 'over', turn, drawer: '', options: [], got: [], endsAt: 0, seq: b.seq + 1 };
    const drawer = b.players[turn % b.players.length];
    return { ...b, phase: 'pick', turn, drawer, options: pickWords(used), word: '', got: [], endsAt: Date.now() + PICK_MS, seq: b.seq + 1 };
  };
  const endTurn = (b: Board): Board => ({ ...b, phase: 'between', endsAt: Date.now() + BETWEEN_MS, seq: b.seq + 1 });
  const tick = () => {
    if (!host) return;
    const b = st.board;
    if (!b.endsAt || Date.now() < b.endsAt) return;
    if (b.phase === 'draw') setBoard(endTurn(b));
    else if (b.phase === 'between') setBoard(nextTurn(b));
    else if (b.phase === 'pick') { // the drawer dawdled (or left): pick for them
      const word = b.options[0] ?? 'star';
      used.add(word);
      setBoard({ ...b, phase: 'draw', word, endsAt: Date.now() + DRAW_MS, seq: b.seq + 1 });
    }
  };
  const feed = (g: Guess) => { st = { ...st, feed: [...st.feed.slice(-29), g] }; send({ t: 'feed', g }); publish(); };
  const judge = (id: string, turn: number, text: string) => {
    const b = st.board;
    if (b.phase !== 'draw' || turn !== b.turn || id === b.drawer || b.got.includes(id) || !text.trim()) return;
    const right = matches(text, b.word);
    feed({ id, text: right ? '' : text.slice(0, 40), right, turn, at: Date.now() });
    if (!right) return;
    const got = [...b.got, id];
    const scores = { ...b.scores, [id]: (b.scores[id] ?? 0) + guessPoints(b.got.length), [b.drawer]: (b.scores[b.drawer] ?? 0) + DRAWER_POINTS };
    const everyone = b.players.filter((p) => p !== b.drawer && here(p)).every((p) => got.includes(p));
    setBoard(everyone ? endTurn({ ...b, got, scores }) : { ...b, got, scores, seq: b.seq + 1 });
  };

  if (!supabase || !c.circle || !c.me) { st = { ...st, status: 'error' }; publish(); return { start() {}, again() {}, setRounds() {}, pick() {}, guess() {}, stroke() {}, clear() {}, react() {}, leave() {} }; }
  ch = supabase.channel(`doodle-${c.circle}-${room}`, { config: { broadcast: { self: false }, presence: { key: me } } });
  ch.on('presence', { event: 'sync' }, () => {
    seen = Object.values(ch!.presenceState<Presence>()).map((l) => l[0]).filter(Boolean).sort((a, b) => a.at - b.at);
    seen.forEach((p) => names.set(p.id, p.name));
    const h = seen.find((p) => p.host);
    if (host) {
      const b = st.board;
      if (b.phase === 'lobby') { // seats go to whoever is here, in arrival order, the host first
        const ids = [me, ...seen.filter((p) => !p.host && p.id !== me).map((p) => p.id)].slice(0, MAX_PLAYERS);
        if (ids.join() !== b.players.join()) { st = { ...st, board: { ...b, players: ids, seq: b.seq + 1 } }; share(); }
      }
    } else if (h) {
      if (st.status === 'joining') { st = { ...st, status: 'ready' }; send({ t: 'hello', id: me }); }
    } else if (st.status === 'ready' || Date.now() - joinedAt > 3000) st = { ...st, status: 'closed' };
    st = { ...st, players: players() };
    publish(); list();
  });
  ch.on('broadcast', { event: 'm' }, ({ payload: m }: { payload: Msg }) => {
    if (m.t === 'react') { st = { ...st, react: { id: m.id, k: m.k, at: Date.now() } }; publish(); return; }
    if (m.t === 'stroke') { if (m.turn === st.board.turn) onStroke(m.s); return; }
    if (m.t === 'clear') { if (m.turn === st.board.turn) onStroke(null); return; }
    if (host) {
      if (m.t === 'hello') share();
      else if (m.t === 'guess') judge(m.id, m.turn, m.text);
      else if (m.t === 'pick' && m.id === st.board.drawer && m.turn === st.board.turn && st.board.phase === 'pick') {
        used.add(m.word);
        setBoard({ ...st.board, phase: 'draw', word: m.word, endsAt: Date.now() + DRAW_MS, seq: st.board.seq + 1 });
      }
    } else if (m.t === 'state') {
      const b = m.b;
      if (b.seq < st.board.seq && b.round === st.board.round) return;
      if (b.phase === 'lobby' && !b.players.includes(me) && b.players.length >= MAX_PLAYERS) st = { ...st, status: 'full' };
      if ((st.board.phase !== b.phase || st.board.turn !== b.turn) && (b.phase === 'pick')) onStroke(null); // a fresh canvas each turn
      st = { ...st, board: { ...b, endsAt: m.in ? Date.now() + m.in : 0 } };
      st = { ...st, players: players() };
      publish();
    } else if (m.t === 'feed') { st = { ...st, feed: [...st.feed.slice(-29), m.g] }; publish(); }
  });
  ch.subscribe(async (s) => {
    if (s === 'SUBSCRIBED') {
      await ch?.track({ id: me, name: myName, host, at: joinedAt } satisfies Presence);
      if (host) { st = { ...st, status: 'ready', board: { ...st.board, players: [me] }, players: players() }; publish(); }
      else setTimeout(() => { if (st.status === 'joining') { st = { ...st, status: 'closed' }; publish(); } }, 4000);
    } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { st = { ...st, status: 'error' }; publish(); }
  });
  if (host) { listed = true; void openLobby().then(list); clock = setInterval(tick, 250) as unknown as number; }

  return {
    /** Host: start the game with everyone here. */
    start() {
      if (!host || st.board.players.length < 2) return;
      const b = st.board;
      used.clear();
      const scores: Record<string, number> = {}; b.players.forEach((p) => { scores[p] = 0; });
      const first = { ...b, round: b.round + 1, phase: 'pick' as Phase, turn: 0, drawer: b.players[0], options: pickWords(used), word: '', got: [], scores, endsAt: Date.now() + PICK_MS, seq: b.seq + 1 };
      onStroke(null);
      setBoard(first);
    },
    /** Host: back to the waiting room after a game (friends can join or leave), keeping the scores on show until Start. */
    again() { if (host) setBoard({ ...st.board, phase: 'lobby', drawer: '', options: [], word: '', got: [], endsAt: 0, seq: st.board.seq + 1 }); },
    setRounds(n: 1 | 2) { if (host && st.board.phase === 'lobby') setBoard({ ...st.board, roundsEach: n, seq: st.board.seq + 1 }); },
    /** The drawer picks a word. */
    pick(word: string) {
      const b = st.board;
      if (b.drawer !== me || b.phase !== 'pick') return;
      if (host) { used.add(word); setBoard({ ...b, phase: 'draw', word, endsAt: Date.now() + DRAW_MS, seq: b.seq + 1 }); }
      else send({ t: 'pick', id: me, turn: b.turn, word });
    },
    /** A guess (the host checks it). */
    guess(text: string) { if (host) judge(me, st.board.turn, text); else send({ t: 'guess', id: me, turn: st.board.turn, text }); },
    /** The drawer's strokes: shown here already, sent to the others. */
    stroke(s: Stroke) { if (st.board.drawer === me) send({ t: 'stroke', turn: st.board.turn, s }); },
    clear() { if (st.board.drawer === me) send({ t: 'clear', turn: st.board.turn }); },
    react(k: number) { st = { ...st, react: { id: me, k, at: Date.now() } }; send({ t: 'react', id: me, k }); publish(); },
    leave() {
      clearInterval(clock);
      if (ch) void supabase!.removeChannel(ch);
      ch = null;
      if (listed) { listed = false; void lobby?.untrack(); closeLobby(); }
    },
  };
}

// ---------- the circle's open rooms (one shared channel per phone, as the other live games) ----------
let lobby: RealtimeChannel | null = null, lobbyUsers = 0, lobbyReady: Promise<void> = Promise.resolve();
const lobbyListeners = new Set<() => void>();
function openLobby() {
  const c = getCloud();
  lobbyUsers++;
  if (!lobby && supabase && c.circle) {
    const ch = lobby = supabase.channel(`doodle-lobby-${c.circle}`, { config: { presence: { key: c.me ?? 'me' } } });
    ch.on('presence', { event: 'sync' }, () => lobbyListeners.forEach((f) => f()));
    lobbyReady = new Promise((res) => ch.subscribe((s) => { if (s === 'SUBSCRIBED') res(); }));
  }
  return lobbyReady;
}
function closeLobby() {
  lobbyUsers--;
  setTimeout(() => { if (lobbyUsers <= 0 && lobby) { void supabase!.removeChannel(lobby); lobby = null; lobbyUsers = 0; } }, 1500);
}
export type OpenRoom = { room: string; host: string; count: number; at: number };
export const openRooms = (): OpenRoom[] =>
  Object.values(lobby?.presenceState<OpenRoom & { open?: boolean }>() ?? {}).map((l) => l[0])
    .filter((r) => r?.room && r.open).map(({ room, host, count, at }) => ({ room, host, count, at })).sort((a, b) => b.at - a.at);
export function useOpenRooms(): OpenRoom[] {
  const [list, setList] = useState<OpenRoom[]>([]);
  useEffect(() => {
    if (!supabase || !getCloud().circle) return;
    const read = () => setList(openRooms());
    lobbyListeners.add(read);
    void openLobby().then(read);
    return () => { lobbyListeners.delete(read); closeLobby(); };
  }, []);
  return list;
}
