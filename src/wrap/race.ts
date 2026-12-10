// The live race (decision 73c): 2 to 4 friends play the same level at the same time. No tables: a Supabase realtime
// channel per race carries who is there (presence) and everyone's progress (broadcast). The host runs the room: they
// pick the level, start the countdown and call rematches. A circle-wide channel lists the races open to join.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'preact/hooks';
import { supabase } from '../lib/supabase';
import { getCloud } from '../state/cloud';

export const MAX_RACERS = 4;
export type Phase = 'lobby' | 'countdown' | 'racing';
export type Racer = { id: string; name: string; host: boolean; wrapped: number; moves: number; doneMs?: number; left?: boolean };
export type Race = {
  room: string; level: string; host: string; phase: Phase; startAt: number; round: number;
  racers: Racer[]; // in the order they joined
  status: 'joining' | 'ready' | 'closed' | 'full' | 'started' | 'error';
  react: { id: string; k: number; at: number } | null; // the newest quick reaction (who, which, when)
};
type Presence = { id: string; name: string; host: boolean; level?: string; phase?: Phase; round?: number; at: number };
type Msg =
  | { t: 'start'; in: number; round: number; level: string }
  | { t: 'progress'; id: string; round: number; wrapped: number; moves: number; doneMs?: number }
  | { t: 'level'; level: string }
  | { t: 'react'; id: string; k: number };

export const newRoom = () => Math.random().toString(36).slice(2, 8);

/** One race room. Changes are pushed to `on`; call the returned functions to act. */
export function joinRace(room: string, level: string, host: boolean, on: (r: Race) => void) {
  const c = getCloud();
  const me = c.me!, myName = c.members.find((m) => m.user_id === me)?.name ?? 'You';
  let race: Race = { room, level, host: host ? me : '', phase: 'lobby', startAt: 0, round: 0, racers: [], status: 'joining', react: null };
  const progress = new Map<string, Omit<Racer, 'id' | 'name' | 'host'>>();
  let seen: Presence[] = [];
  let ch: RealtimeChannel | null = null;
  let listed = false;
  const joinedAt = Date.now();

  const publish = () => {
    const present = new Map(seen.map((p) => [p.id, p]));
    const ids = [...new Set([...seen.sort((a, b) => a.at - b.at).map((p) => p.id), ...progress.keys()])];
    race = {
      ...race,
      racers: ids.flatMap((id) => {
        const p = present.get(id), pr = progress.get(id);
        if (!p && !pr) return [];
        const name = p?.name ?? c.members.find((m) => m.user_id === id)?.name ?? 'Friend';
        return [{ id, name, host: id === race.host, wrapped: pr?.wrapped ?? 0, moves: pr?.moves ?? 0, doneMs: pr?.doneMs, left: !p }];
      }),
    };
    on(race);
  };
  const track = () => ch?.track({ id: me, name: myName, host, at: joinedAt, ...(host ? { level: race.level, phase: race.phase, round: race.round } : {}) } satisfies Presence);
  // the host lists the race on the circle's channel while it's open to join
  const list = () => { if (host && listed) void lobbyChannel()?.track({ room, level: race.level, host: myName, count: race.racers.filter((r) => !r.left).length, open: race.phase === 'lobby' }); };

  if (!supabase || !c.circle) { race = { ...race, status: 'error' }; on(race); return { leave() {}, start() {}, report() {}, setLevel() {}, react() {} }; }
  ch = supabase.channel(`wrap-race-${c.circle}-${room}`, { config: { broadcast: { self: false }, presence: { key: me } } });
  ch.on('presence', { event: 'sync' }, () => {
    seen = Object.values(ch!.presenceState<Presence>()).map((l) => l[0]).filter(Boolean);
    const h = seen.find((p) => p.host);
    if (!host) {
      if (h) {
        race = { ...race, host: h.id, level: h.level ?? race.level };
        if (race.status === 'joining') {
          const others = seen.filter((p) => p.id !== me).length;
          race = { ...race, status: h.phase && h.phase !== 'lobby' && race.round === 0 ? 'started' : others >= MAX_RACERS ? 'full' : 'ready' };
        }
      } else if ((race.status === 'ready' && race.phase === 'lobby') || race.status === 'joining') {
        // no host: the race is over (or the invite is old); give a moment for presence to arrive first
        if (Date.now() - joinedAt > 3000 || race.status === 'ready') race = { ...race, status: 'closed' };
      }
    }
    publish(); list();
  });
  ch.on('broadcast', { event: 'm' }, ({ payload }: { payload: Msg }) => {
    if (payload.t === 'react') { race = { ...race, react: { id: payload.id, k: payload.k, at: Date.now() } }; publish(); return; }
    if (payload.t === 'start') {
      progress.clear();
      race = { ...race, phase: 'countdown', startAt: Date.now() + payload.in, round: payload.round, level: payload.level, status: race.status === 'started' ? 'ready' : race.status };
      if (race.status !== 'ready') return;
      schedule();
    } else if (payload.t === 'progress' && payload.round === race.round) {
      progress.set(payload.id, { wrapped: payload.wrapped, moves: payload.moves, doneMs: payload.doneMs });
    } else if (payload.t === 'level') race = { ...race, level: payload.level };
    publish();
  });
  ch.subscribe(async (s) => {
    if (s === 'SUBSCRIBED') {
      await track();
      if (host) { race = { ...race, status: 'ready' }; publish(); }
      else setTimeout(() => { if (race.status === 'joining') { race = { ...race, status: 'closed' }; publish(); } }, 4000);
    } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { race = { ...race, status: 'error' }; publish(); }
  });
  if (host) { listed = true; void openLobby().then(list); }

  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { race = { ...race, phase: 'racing' }; publish(); list(); }, Math.max(0, race.startAt - Date.now()));
  };
  const send = (m: Msg) => void ch?.send({ type: 'broadcast', event: 'm', payload: m });

  return {
    /** Host: start (or rematch) — everyone counts down 3, 2, 1 together. */
    start() {
      if (!host) return;
      progress.clear();
      race = { ...race, phase: 'countdown', startAt: Date.now() + 3500, round: race.round + 1 };
      send({ t: 'start', in: 3500, round: race.round, level: race.level });
      void track(); schedule(); publish(); list();
    },
    /** Host: choose the level in the lobby. */
    setLevel(level: string) {
      if (!host) return;
      race = { ...race, level }; send({ t: 'level', level }); void track(); publish(); list();
    },
    /** A quick reaction (heart, star, ha ha, flower) that pops up on everyone's screen. */
    react(k: number) { race = { ...race, react: { id: me, k, at: Date.now() } }; send({ t: 'react', id: me, k }); publish(); },
    /** My progress (after every move, and when I finish). */
    report(wrapped: number, moves: number, doneMs?: number) {
      progress.set(me, { wrapped, moves, doneMs });
      send({ t: 'progress', id: me, round: race.round, wrapped, moves, doneMs });
      publish();
    },
    leave() {
      clearTimeout(timer);
      if (ch) void supabase!.removeChannel(ch);
      ch = null;
      if (listed) { listed = false; void lobbyChannel()?.untrack(); closeLobby(); }
    },
  };
}

// ---------- the circle's list of open races: one shared channel per phone ----------
// (supabase-js hands back the same channel for the same name, so the list and a host's listing must share it; it closes
// a moment after its last user, so moving from the list into a race you host doesn't drop it.)
let lobby: RealtimeChannel | null = null, lobbyUsers = 0, lobbyReady: Promise<void> = Promise.resolve();
const lobbyListeners = new Set<() => void>();
const lobbyChannel = () => lobby;
function openLobby() {
  const c = getCloud();
  lobbyUsers++;
  if (!lobby && supabase && c.circle) {
    const ch = lobby = supabase.channel(`wrap-races-${c.circle}`, { config: { presence: { key: c.me ?? 'me' } } });
    ch.on('presence', { event: 'sync' }, () => lobbyListeners.forEach((f) => f()));
    lobbyReady = new Promise((res) => ch.subscribe((st) => { if (st === 'SUBSCRIBED') res(); }));
  }
  return lobbyReady;
}
function closeLobby() {
  lobbyUsers--;
  setTimeout(() => { if (lobbyUsers <= 0 && lobby) { void supabase!.removeChannel(lobby); lobby = null; lobbyUsers = 0; } }, 1500);
}

export type OpenRace = { room: string; level: string; host: string; count: number };
/** Races in the circle that are waiting in their lobby (for the With friends tab). */
export function useOpenRaces(): OpenRace[] {
  const [list, setList] = useState<OpenRace[]>([]);
  useEffect(() => {
    if (!supabase || !getCloud().circle) return;
    const read = () => {
      const all = Object.values(lobby?.presenceState<OpenRace & { open?: boolean }>() ?? {}).map((l) => l[0]).filter((r) => r?.room && r.open);
      setList(all.map(({ room, level, host, count }) => ({ room, level, host, count })));
    };
    lobbyListeners.add(read);
    void openLobby().then(read);
    return () => { lobbyListeners.delete(read); closeLobby(); };
  }, []);
  return list;
}

// ---------- invites travel as group-chat messages with a tag the chat shows as a card ----------
const TAG = /\s*\[race:(\w+):([\w-]+)\]\s*$/;
export const inviteText = (room: string, level: { id: string; name: string }) => `🏁 Race me on ${level.id} · ${level.name}! [race:${room}:${level.id}]`;
export function readInvite(text: string): { room: string; level: string } | null {
  const m = TAG.exec(text);
  return m ? { room: m[1], level: m[2] } : null;
}
