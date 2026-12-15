// Snake Royale's live room (decision 100): 2–4 of the circle on one channel, the host's phone running the sim and
// sending every tick (about seven a second, a few hundred bytes each); the guests send which way they want to go.
// Waiting room, a 3-2-1 start sent as "in N ms", the round, the standings, play again — the same shape as the other
// live games (presence for who's here, broadcast for the game, no tables; a circle-wide channel lists open rooms).
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'preact/hooks';
import { inviteTag } from '../invite';
import { supabase } from '../../lib/supabase';
import { getCloud } from '../../state/cloud';
import { type Dir, type Food, newWorld, type Snake, standings, steer, step, tickMs, type World } from './engine';

export const MAX_PLAYERS = 4, START_IN = 3200;
export type Phase = 'lobby' | 'countdown' | 'playing' | 'over';
export type Frame = { tick: number; snakes: Pick<Snake, 'id' | 'seat' | 'cells' | 'dir' | 'alive' | 'score' | 'bot'>[]; food: Food[]; over: boolean };
export type Player = { id: string; name: string; here: boolean; host: boolean; seat: number };
export type Room = {
  room: string;
  status: 'joining' | 'ready' | 'closed' | 'full' | 'error';
  host: boolean;
  phase: Phase;
  round: number;
  players: Player[]; // seats in join order
  fill: boolean; // host: fill empty seats with bots
  startAt: number; // this phone's clock
  frame: Frame | null;
  results: { id: string; score: number }[] | null;
  react: { id: string; k: number; at: number } | null;
};
type Presence = { id: string; name: string; host: boolean; at: number };
type Msg =
  | { t: 'lobby'; round: number; players: string[]; fill: boolean; phase: Phase; results: Room['results'] }
  | { t: 'start'; round: number; in: number; players: string[]; seed: number }
  | { t: 'frame'; round: number; f: Frame }
  | { t: 'dir'; id: string; round: number; d: Dir }
  | { t: 'hello'; id: string }
  | { t: 'react'; id: string; k: number };

const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newRoom = () => Array.from({ length: 4 }, () => CODE[Math.floor(Math.random() * CODE.length)]).join('');
export const cleanRoom = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
export const inviteText = (room: string) => `🐍 Snake Royale! Last one slithering wins, room ${room} ${inviteTag('snake', room)}`;
export const BOT_NAMES = ['Mochi', 'Suki', 'Bonbon'];
export const botId = (k: number) => `bot-${k}`;
export const isBotId = (id: string) => id.startsWith('bot-');
export const frameOf = (w: World): Frame => ({ tick: w.tick, snakes: w.snakes.map((s) => ({ id: s.id, seat: s.seat, cells: s.cells, dir: s.dir, alive: s.alive, score: s.score, bot: s.bot })), food: w.food, over: w.over });

export function joinRoom(room: string, host: boolean, on: (r: Room) => void) {
  const c = getCloud();
  const me = c.me ?? 'me', myName = c.members.find((m) => m.user_id === me)?.name ?? 'You';
  let st: Room = { room, status: 'joining', host, phase: 'lobby', round: 0, players: [], fill: true, startAt: 0, frame: null, results: null, react: null };
  let seen: Presence[] = [];
  let ch: RealtimeChannel | null = null;
  let listed = false, world: World | null = null, timer = 0, seats: string[] = [];
  const joinedAt = Date.now();
  const names = new Map<string, string>();
  const publish = () => on(st);
  const send = (m: Msg) => void ch?.send({ type: 'broadcast', event: 'm', payload: m });
  const here = (id: string) => seen.some((p) => p.id === id);
  const list = () => { if (host && listed) void lobby?.track({ room, host: myName, open: st.phase === 'lobby' && seats.length < MAX_PLAYERS, count: seats.length, at: joinedAt }); };
  const players = (ids: string[]): Player[] => ids.map((id, seat) => ({ id, name: isBotId(id) ? BOT_NAMES[Number(id.slice(4))] ?? 'Bot' : names.get(id) ?? c.members.find((m) => m.user_id === id)?.name ?? (id === me ? myName : 'Friend'), here: isBotId(id) || here(id), host: id === (host ? me : seen.find((p) => p.host)?.id), seat }));
  const shareLobby = () => send({ t: 'lobby', round: st.round, players: seats, fill: st.fill, phase: st.phase, results: st.results });

  // ---------- the host's sim ----------
  const tick = () => {
    if (!world || !host) return;
    step(world);
    const f = frameOf(world);
    st = { ...st, frame: f };
    send({ t: 'frame', round: st.round, f });
    if (world.over) {
      const results = standings(world).map((s) => ({ id: s.id, score: s.score }));
      st = { ...st, phase: 'over', results };
      send({ t: 'lobby', round: st.round, players: seats, fill: st.fill, phase: 'over', results });
      publish(); return;
    }
    publish();
    timer = setTimeout(tick, tickMs(world.tick)) as unknown as number;
  };

  if (!supabase || !c.circle || !c.me) { st = { ...st, status: 'error' }; publish(); return { start() {}, again() {}, setFill() {}, steer() {}, react() {}, leave() {} }; }
  ch = supabase.channel(`snake-${c.circle}-${room}`, { config: { broadcast: { self: false }, presence: { key: me } } });
  ch.on('presence', { event: 'sync' }, () => {
    seen = Object.values(ch!.presenceState<Presence>()).map((l) => l[0]).filter(Boolean).sort((a, b) => a.at - b.at);
    seen.forEach((p) => names.set(p.id, p.name));
    const h = seen.find((p) => p.host);
    if (host) {
      if (st.phase === 'lobby' || st.phase === 'over') {
        const ids = [me, ...seen.filter((p) => !p.host && p.id !== me).map((p) => p.id)].slice(0, MAX_PLAYERS);
        if (ids.join() !== seats.join()) { seats = ids; shareLobby(); }
      }
    } else if (h) {
      if (st.status === 'joining') { st = { ...st, status: 'ready' }; send({ t: 'hello', id: me }); }
    } else if (st.status === 'ready' || Date.now() - joinedAt > 3000) st = { ...st, status: 'closed' };
    st = { ...st, players: players(seats) };
    publish(); list();
  });
  ch.on('broadcast', { event: 'm' }, ({ payload: m }: { payload: Msg }) => {
    if (m.t === 'react') { st = { ...st, react: { id: m.id, k: m.k, at: Date.now() } }; publish(); return; }
    if (host) {
      if (m.t === 'hello') { shareLobby(); if (st.phase === 'countdown') send({ t: 'start', round: st.round, in: st.startAt - Date.now(), players: seats, seed: world?.seed ?? 1 }); }
      else if (m.t === 'dir' && world && m.round === st.round && st.phase === 'playing') steer(world, m.id, m.d);
      return;
    }
    if (m.t === 'lobby') {
      seats = m.players;
      if (!seats.includes(me) && seats.length >= MAX_PLAYERS && m.phase === 'lobby') st = { ...st, status: 'full' };
      st = { ...st, round: m.round, fill: m.fill, phase: m.phase === 'over' ? 'over' : st.phase === 'playing' && m.phase === 'lobby' ? 'lobby' : m.phase, results: m.results, players: players(seats) };
      if (m.phase === 'lobby') st = { ...st, phase: 'lobby', frame: null };
      publish();
    } else if (m.t === 'start') {
      seats = m.players;
      st = { ...st, phase: 'countdown', round: m.round, startAt: Date.now() + m.in, frame: null, results: null, players: players(seats) };
      publish();
    } else if (m.t === 'frame' && m.round === st.round) {
      if (st.frame && m.f.tick < st.frame.tick) return;
      st = { ...st, phase: m.f.over ? st.phase : 'playing', frame: m.f };
      publish();
    }
  });
  ch.subscribe(async (s) => {
    if (s === 'SUBSCRIBED') {
      await ch?.track({ id: me, name: myName, host, at: joinedAt } satisfies Presence);
      if (host) { seats = [me]; st = { ...st, status: 'ready', players: players(seats) }; publish(); }
      else setTimeout(() => { if (st.status === 'joining') { st = { ...st, status: 'closed' }; publish(); } }, 4000);
    } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { st = { ...st, status: 'error' }; publish(); }
  });
  if (host) { listed = true; void openLobby().then(list); }

  return {
    /** Host: count down and play, bots filling the empty seats if `fill`. */
    start() {
      if (!host || (st.phase !== 'lobby' && st.phase !== 'over')) return;
      const humans = seats.filter((id) => !isBotId(id) && here(id));
      const ids = [...humans];
      if (st.fill) for (let k = 0; ids.length < MAX_PLAYERS && k < 3; k++) ids.push(botId(k));
      if (ids.length < 2) return;
      seats = ids;
      const seed = (Date.now() % 100000) + 7, round = st.round + 1;
      world = newWorld(ids.map((id) => ({ id, bot: isBotId(id) })), seed);
      st = { ...st, phase: 'countdown', round, startAt: Date.now() + START_IN, frame: frameOf(world), results: null, players: players(seats) };
      send({ t: 'start', round, in: START_IN, players: seats, seed });
      publish(); list();
      clearTimeout(timer);
      timer = setTimeout(() => { st = { ...st, phase: 'playing' }; publish(); tick(); }, START_IN) as unknown as number;
    },
    /** Host: back to the waiting room. */
    again() {
      if (!host) return;
      clearTimeout(timer); world = null;
      seats = [me, ...seen.filter((p) => !p.host && p.id !== me).map((p) => p.id)].slice(0, MAX_PLAYERS);
      st = { ...st, phase: 'lobby', frame: null, results: null, players: players(seats) };
      shareLobby(); publish(); list();
    },
    setFill(f: boolean) { if (host) { st = { ...st, fill: f }; shareLobby(); publish(); } },
    /** Which way next (the host steers its own snake directly). */
    steer(d: Dir) { if (host) { if (world) steer(world, me, d); } else send({ t: 'dir', id: me, round: st.round, d }); },
    react(k: number) { st = { ...st, react: { id: me, k, at: Date.now() } }; send({ t: 'react', id: me, k }); publish(); },
    leave() {
      clearTimeout(timer); world = null;
      if (ch) void supabase!.removeChannel(ch);
      ch = null;
      if (listed) { listed = false; void lobby?.untrack(); closeLobby(); }
    },
  };
}

// ---------- the circle's open rooms ----------
let lobby: RealtimeChannel | null = null, lobbyUsers = 0, lobbyReady: Promise<void> = Promise.resolve();
const lobbyListeners = new Set<() => void>();
function openLobby() {
  const c = getCloud();
  lobbyUsers++;
  if (!lobby && supabase && c.circle) {
    const ch = lobby = supabase.channel(`snake-lobby-${c.circle}`, { config: { presence: { key: c.me ?? 'me' } } });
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
