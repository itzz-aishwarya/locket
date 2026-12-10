// The live race: 2 to 4 friends in the circle race the same track at the same time. Like Wrap It Up!'s race (src/wrap/race.ts)
// there are no tables: a realtime channel per room carries who is there (presence: name, kart, ready, host) and the race
// (broadcast). The host picks the track, starts everyone with "start in 3500 ms" (never a clock time, as phones' clocks
// differ) plus the grid and a seed, drives the computer racers that fill the empty spots, and has the final word on the
// results. Every phone drives only its own kart and sends where it is ~8 times a second; the others are drawn from that.
// A circle-wide channel lists the rooms waiting in their lobby.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'preact/hooks';
import { inviteTag } from '../invite';
import { supabase } from '../../lib/supabase';
import { getCloud } from '../../state/cloud';
import { isKart, isTrack, type KartId, type TrackId } from './data';
import type { Peel } from './sim';

export const MAX_RACERS = 4;
export const START_IN = 3500;
export type Phase = 'lobby' | 'racing';
export type Player = { id: string; name: string; kart: KartId; ready: boolean; host: boolean; here: boolean };
/** Who lines up, in grid order: friends (by id) and computer racers (bot: index into BOTS). */
export type GridSpot = { id: string; name: string; kart: KartId; bot?: number };
export type Result = { id: string; ms: number | null; d: number };
export type Room = {
  room: string;
  status: 'joining' | 'ready' | 'waiting' | 'closed' | 'full' | 'error'; // waiting: joined while a race is on
  host: string; hostHere: boolean;
  track: TrackId; fill: boolean;
  phase: Phase; round: number; startAt: number; seed: number; grid: GridSpot[];
  players: Player[]; // here now, in the order they came
  finishes: Record<string, number>; // this round's finish times (ms)
  results: Result[] | null; // the host's final results for this round
  react: { id: string; k: number; at: number } | null;
};
/** Where a kart is, as last heard (fx bits: 1 shield, 2 boost, 4 spin, 8 left the race). */
export type Snap = { d: number; x: number; v: number; f: number; fx: number; at: number };
type Presence = { id: string; name: string; kart: KartId; ready: boolean; host: boolean; at: number; track?: TrackId; fill?: boolean; phase?: Phase; round?: number };
type Msg =
  | { t: 'start'; in: number; round: number; track: TrackId; seed: number; grid: GridSpot[] }
  | { t: 'st'; round: number; k: [string, number, number, number, number, number][] }
  | { t: 'peel'; round: number; peel: Peel }
  | { t: 'hit'; round: number; key: string }
  | { t: 'fin'; round: number; id: string; ms: number }
  | { t: 'res'; round: number; list: Result[] }
  | { t: 'set'; track: TrackId; fill: boolean }
  | { t: 'react'; id: string; k: number }
  | { t: 'hello'; id: string };
export type LiveEvent = { t: 'peel'; peel: Peel } | { t: 'hit'; key: string };

const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newRoom = () => Array.from({ length: 4 }, () => CODE[Math.floor(Math.random() * CODE.length)]).join('');
export const inviteText = (trackTitle: string, room: string) => `🏎️ Race me in Sweet Rally on ${trackTitle}! ${inviteTag('rally', room)}`;

/** Joins (or, as host, opens) a race room. Room changes go to `on`; karts' positions are read from `snaps` by the race loop. */
export function joinRoom(room: string, host: boolean, kart: KartId, track: TrackId, on: (r: Room) => void) {
  const c = getCloud();
  const me = c.me ?? 'me', myName = c.members.find((m) => m.user_id === me)?.name ?? 'You';
  let st: Room = {
    room, status: 'joining', host: host ? me : '', hostHere: host, track, fill: true, phase: 'lobby', round: 0, startAt: 0, seed: 0, grid: [],
    players: [], finishes: {}, results: null, react: null,
  };
  let mine = { kart, ready: host };
  let seen: Presence[] = [];
  let ch: RealtimeChannel | null = null;
  let listed = false;
  const joinedAt = Date.now();
  const snaps = new Map<string, Snap>();
  const listeners = new Set<(e: LiveEvent) => void>();
  const publish = () => on(st);
  const send = (m: Msg) => void ch?.send({ type: 'broadcast', event: 'm', payload: m });
  // presence updates are coalesced (one every 400 ms at most, and only when something changed): the realtime server limits
  // how often a socket may update presence, and a burst (track + fill + someone readying up) would otherwise be dropped
  const coalesce = (send: (p: object) => Promise<unknown> | undefined, payload: () => object | null) => {
    let last = '', timer = 0, at = 0;
    const flush = async () => {
      timer = 0;
      const p = payload();
      if (!p) return;
      const k = JSON.stringify(p);
      if (k === last) return;
      last = k; at = Date.now();
      await send(p);
    };
    return () => {
      if (timer) return Promise.resolve();
      const due = Math.max(0, at + 400 - Date.now());
      if (!due) return flush();
      timer = setTimeout(() => void flush(), due) as unknown as number;
      return Promise.resolve();
    };
  };
  const track_ = coalesce((p) => ch?.track(p), () => ({ id: me, name: myName, kart: mine.kart, ready: mine.ready, host, at: joinedAt, ...(host ? { track: st.track, fill: st.fill, phase: st.phase, round: st.round } : {}) } satisfies Presence));
  const listNow = coalesce((p) => lobby?.track(p), () => (host && listed ? { room, track: st.track, host: myName, count: st.players.length, open: st.phase === 'lobby' && st.players.length < MAX_RACERS, at: joinedAt } : null));
  const list = () => { if (host && listed) void listNow(); };
  const players = (): Player[] => seen.map((p) => ({ id: p.id, name: p.name, kart: isKart(p.kart) ? p.kart : 'strawberry', ready: p.host || p.ready, host: p.host, here: true }));

  const fail = () => ({ snaps, onEvent: () => () => {}, setTrack() {}, setFill() {}, setKart() {}, setReady() {}, start() {}, sendState() {}, peel() {}, hit() {}, finish() {}, results() {}, react() {}, toLobby() {}, leave() {} });
  if (!supabase || !c.circle || !c.me) { st = { ...st, status: 'error' }; publish(); return fail(); }
  ch = supabase.channel(`rally-${c.circle}-${room}`, { config: { broadcast: { self: false }, presence: { key: me } } });
  ch.on('presence', { event: 'sync' }, () => {
    seen = Object.values(ch!.presenceState<Presence>()).map((l) => l[0]).filter(Boolean).sort((a, b) => a.at - b.at);
    const h = seen.find((p) => p.host);
    if (!host) {
      if (h) {
        const was = st.phase;
        st = { ...st, host: h.id, hostHere: true, track: isTrack(h.track) ? h.track : st.track, fill: h.fill ?? st.fill };
        if (st.status === 'joining') {
          const others = seen.filter((p) => p.id !== me).length;
          st = { ...st, status: others >= MAX_RACERS ? 'full' : h.phase === 'racing' ? 'waiting' : 'ready' };
          if (st.status !== 'full') send({ t: 'hello', id: me });
        } else if (st.status === 'waiting' && h.phase === 'lobby') st = { ...st, status: 'ready' };
        if (h.phase === 'lobby' && was === 'racing' && st.status === 'ready') st = { ...st, phase: 'lobby', results: st.results }; // the host went back to the lobby
      } else if (st.status === 'ready' || st.status === 'waiting' || (st.status === 'joining' && Date.now() - joinedAt > 3000)) {
        st = { ...st, hostHere: false };
        if (st.phase === 'lobby' || st.status !== 'ready') st = { ...st, status: 'closed' }; // in a race, carry on and finish
      }
    }
    st = { ...st, players: players() };
    // someone who left mid-race: mark their kart
    for (const g of st.grid) if (!g.id.startsWith('bot-') && g.id !== me && !seen.some((p) => p.id === g.id)) { const s = snaps.get(g.id); if (s) s.fx |= 8; else snaps.set(g.id, { d: 0, x: 0, v: 0, f: 0, fx: 8, at: Date.now() }); }
    publish(); list();
  });
  ch.on('broadcast', { event: 'm' }, ({ payload: m }: { payload: Msg }) => {
    if (m.t === 'start') {
      if (m.round === st.round && st.phase === 'racing' && st.status !== 'waiting') return; // a repeat for a late joiner
      snaps.clear();
      st = { ...st, phase: 'racing', round: m.round, track: m.track, seed: m.seed, grid: m.grid, startAt: Date.now() + m.in, finishes: {}, results: null };
      if (st.status === 'waiting' && m.grid.some((g) => g.id === me)) st = { ...st, status: 'ready' };
      else if (!host && st.status === 'ready' && !m.grid.some((g) => g.id === me)) st = { ...st, status: 'waiting' }; // not on this grid: wait for the next race
    } else if (m.t === 'st') {
      if (m.round !== st.round) return;
      const now = Date.now();
      for (const [id, d, x, v, f, fx] of m.k) {
        if (id === me) continue;
        const s = snaps.get(id);
        if (s) { s.d = d; s.x = x; s.v = v; s.f = f; s.fx = (s.fx & 8) | fx; s.at = now; } else snaps.set(id, { d, x, v, f, fx, at: now });
      }
      return; // no re-render for positions
    } else if (m.t === 'peel') { if (m.round === st.round) listeners.forEach((l) => l({ t: 'peel', peel: m.peel })); return; }
    else if (m.t === 'hit') { if (m.round === st.round) listeners.forEach((l) => l({ t: 'hit', key: m.key })); return; }
    else if (m.t === 'fin') { if (m.round === st.round) st = { ...st, finishes: { ...st.finishes, [m.id]: m.ms } }; }
    else if (m.t === 'res') { if (m.round === st.round) st = { ...st, results: m.list }; }
    else if (m.t === 'set') st = { ...st, track: isTrack(m.track) ? m.track : st.track, fill: m.fill };
    else if (m.t === 'react') st = { ...st, react: { id: m.id, k: m.k, at: Date.now() } };
    else if (m.t === 'hello') {
      // a late joiner: tell them what's going on (the race, if one is running)
      if (host && st.phase === 'racing') send({ t: 'start', in: st.startAt - Date.now(), round: st.round, track: st.track, seed: st.seed, grid: st.grid });
      if (host) send({ t: 'set', track: st.track, fill: st.fill });
      return;
    }
    publish();
  });
  ch.subscribe(async (s) => {
    if (s === 'SUBSCRIBED') {
      await track_();
      if (host) { st = { ...st, status: 'ready' }; publish(); }
      else setTimeout(() => { if (st.status === 'joining') { st = { ...st, status: 'closed' }; publish(); } }, 4500);
    } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { st = { ...st, status: 'error' }; publish(); }
  });
  if (host) { listed = true; void openLobby().then(list); }

  return {
    snaps,
    /** Bows dropped and picked up by others. Returns a function to stop listening. */
    onEvent(f: (e: LiveEvent) => void) { listeners.add(f); return () => { listeners.delete(f); }; },
    /** Host: the track (in the lobby). */
    setTrack(t: TrackId) { if (!host || st.phase !== 'lobby') return; st = { ...st, track: t }; send({ t: 'set', track: t, fill: st.fill }); void track_(); publish(); list(); },
    /** Host: fill empty spots with computer racers. */
    setFill(on: boolean) { if (!host) return; st = { ...st, fill: on }; send({ t: 'set', track: st.track, fill: on }); void track_(); publish(); },
    setKart(k: KartId) { mine = { ...mine, kart: k }; void track_(); },
    setReady(r: boolean) { mine = { ...mine, ready: r }; void track_(); },
    /** Host: line everyone up and start in 3.5 s. */
    start(grid: GridSpot[], seed: number) {
      if (!host) return;
      snaps.clear();
      st = { ...st, phase: 'racing', round: st.round + 1, seed, grid, startAt: Date.now() + START_IN, finishes: {}, results: null };
      send({ t: 'start', in: START_IN, round: st.round, track: st.track, seed, grid });
      void track_(); publish(); list();
    },
    /** Where my kart (and, for the host, the computer racers) is. */
    sendState(k: [string, number, number, number, number, number][]) { send({ t: 'st', round: st.round, k }); },
    peel(p: Peel) { send({ t: 'peel', round: st.round, peel: p }); },
    hit(key: string) { send({ t: 'hit', round: st.round, key }); },
    finish(id: string, ms: number) { st = { ...st, finishes: { ...st.finishes, [id]: ms } }; send({ t: 'fin', round: st.round, id, ms }); publish(); },
    /** Host: the final results. */
    results(list: Result[]) { if (!host) return; st = { ...st, results: list }; send({ t: 'res', round: st.round, list }); publish(); },
    react(k: number) { st = { ...st, react: { id: me, k, at: Date.now() } }; send({ t: 'react', id: me, k }); publish(); },
    /** Host: back to the lobby for another race. Guests just show the lobby again. */
    toLobby() {
      st = { ...st, phase: 'lobby' };
      if (host) { void track_(); list(); }
      else if (!st.hostHere) st = { ...st, status: 'closed' };
      mine = { ...mine, ready: host };
      void track_();
      publish();
    },
    leave() {
      if (ch) void supabase!.removeChannel(ch);
      ch = null;
      listeners.clear();
      if (listed) { listed = false; void lobby?.untrack(); closeLobby(); }
    },
  };
}
export type RoomApi = ReturnType<typeof joinRoom>;

// ---------- the circle's open rooms: one shared channel per phone ----------
// (supabase-js hands back the same channel object for the same topic within one client, so the list and a host's listing
// must share it; it closes a moment after its last user, so moving from the list into a room you host doesn't drop it.)
let lobby: RealtimeChannel | null = null, lobbyUsers = 0, lobbyReady: Promise<void> = Promise.resolve();
const lobbyListeners = new Set<() => void>();
function openLobby() {
  const c = getCloud();
  lobbyUsers++;
  if (!lobby && supabase && c.circle) {
    const ch = lobby = supabase.channel(`rally-lobby-${c.circle}`, { config: { presence: { key: c.me ?? 'me' } } });
    ch.on('presence', { event: 'sync' }, () => lobbyListeners.forEach((f) => f()));
    lobbyReady = new Promise((res) => ch.subscribe((s) => { if (s === 'SUBSCRIBED') res(); }));
  }
  return lobbyReady;
}
function closeLobby() {
  lobbyUsers--;
  setTimeout(() => { if (lobbyUsers <= 0 && lobby) { void supabase!.removeChannel(lobby); lobby = null; lobbyUsers = 0; } }, 1500);
}

export type OpenRoom = { room: string; track: TrackId; host: string; count: number; at: number };
/** The rooms waiting in their lobby now. */
export const openRooms = (): OpenRoom[] =>
  Object.values(lobby?.presenceState<OpenRoom & { open?: boolean }>() ?? {}).map((l) => l[0])
    .filter((r) => r?.room && r.open && isTrack(r.track)).map(({ room, track, host, count, at }) => ({ room, track, host, count, at })).sort((a, b) => b.at - a.at);
/** Watches the open rooms; returns a function to stop. */
export function watchRooms(on: (list: OpenRoom[]) => void) {
  if (!supabase || !getCloud().circle) return () => {};
  const read = () => on(openRooms());
  lobbyListeners.add(read);
  void openLobby().then(read);
  return () => { lobbyListeners.delete(read); closeLobby(); };
}
export function useOpenRooms(): OpenRoom[] {
  const [rooms, setRooms] = useState<OpenRoom[]>([]);
  useEffect(() => watchRooms(setRooms), []);
  return rooms;
}
