// The race rules, without drawing: karts driving the track (speed, steering, the pull to the outside of bends, grass that
// slows you, drifting and its mini-boost), the gift boxes and their items, dropped bows, bumps, laps and the finish, and the
// computer racers (a racing line, a little rubber-banding, items used sparingly). Each phone simulates only its own kart
// (and the computer racers in solo, or as the host of a live race); other karts are moved by the network.
import type { Look } from '../../avatar/catalog';
import { type Bot, type Frame, type Item, KARTS, type KartId, LAPS, type TrackId } from './data';
import { buildTrack, curveAt, RW, SEG, segAt, type Track } from './track';

export const BOX_X = [-260, -88, 88, 260];
export const BOX_RESPAWN = 4000;
export const SHIELD_S = 12;
// Tuned gentle (decision 82): a calmer top speed, bends that nudge rather than throw, and grass that slows you but
// doesn't strand you. Computer racers share these numbers, so races stay fair.
const ACC = 300, DEC = 420, DEC_GRASS = 560, STEER = 480, CENT = 165;

export type Racer = {
  id: string; name: string; kart: KartId; look: Look; bot: Bot | null; local: boolean; left?: boolean;
  d: number; x: number; v: number; steer: number; frame: Frame;
  drift: -1 | 0 | 1; charge: number; boostT: number; spinT: number; shieldT: number; bumpT: number;
  chain: number; rocket: 0 | 1 | 2; // chain: seconds left to link another drift boost; rocket: 0 none, 1 primed, 2 fired
  item: Item | null; laps: number[]; lapStart: number; finishMs: number | null;
  ai: { lane: number; laneT: number; itemT: number; dodge: number; rnd: () => number };
};
export type Peel = { key: string; d: number; x: number; by: string };
export type Ev =
  | { e: 'pickup' | 'boost' | 'shield' | 'driftBoost' | 'bump' | 'spin' | 'pop' | 'lap' | 'finish'; id: string }
  | { e: 'peel'; id: string; peel: Peel }
  | { e: 'peelHit'; id: string; key: string };
export type World = {
  track: Track; racers: Racer[]; peels: Peel[]; boxes: number[][]; // boxes[row][i] = time it's back (ms of race clock)
  time: number; // ms since GO
  events: Ev[]; rubber: string | null; // rubber-band the computer racers round this racer (solo)
  rnd: () => number; peelSeq: number;
};
export type Input = { steer: number; drift: boolean; item: boolean; brake: boolean };

export const rng = (seed: number) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
export const stats = (k: KartId) => KARTS[k];
export const vmaxOf = (k: KartId) => 600 + 20 * (KARTS[k].speed - 3);

/** Grid slot i: everyone on the same starting line, spread across the road (decision 89: a fair, readable start). */
export const gridSlot = (i: number) => ({ d: -110, x: [-225, -75, 75, 225][i % 4] });

export function newRacer(id: string, name: string, kart: KartId, look: Look, slot: number, bot: Bot | null, local: boolean, seed: number): Racer {
  const g = gridSlot(slot);
  const rnd = rng(seed + slot * 101);
  return {
    id, name, kart, look, bot, local, d: g.d, x: g.x, v: 0, steer: 0, frame: 0, drift: 0, charge: 0, boostT: 0, spinT: 0, shieldT: 0, bumpT: 0, chain: 0, rocket: 0,
    item: null, laps: [], lapStart: 0, finishMs: null, ai: { lane: g.x * 0.6, laneT: 1 + rnd() * 2, itemT: 0, dodge: 0, rnd },
  };
}

export function newWorld(track: TrackId, racers: Racer[], seed: number, rubber: string | null): World {
  const t = buildTrack(track);
  return { track: t, racers, peels: [], boxes: t.boxRows.map(() => BOX_X.map(() => 0)), time: 0, events: [], rubber, rnd: rng(seed), peelSeq: 0 };
}

export const lapOf = (r: Racer, L: number) => Math.min(LAPS, Math.max(1, Math.floor(r.d / L) + 1));
/** Places: finished racers by time, then by distance. */
export function standings(w: World): Racer[] {
  return [...w.racers].sort((a, b) => {
    if (a.finishMs !== null || b.finishMs !== null) return (a.finishMs ?? Infinity) - (b.finishMs ?? Infinity);
    if (!!a.left !== !!b.left) return a.left ? 1 : -1;
    return b.d - a.d;
  });
}

/** An item from a gift box: the further behind, the more likely a heart boost. */
function rollItem(place: number, count: number, r: number): Item {
  const back = count <= 1 ? 0.5 : (place - 1) / (count - 1); // 0 leading … 1 last
  const heart = 0.15 + back * 0.5, bubble = 0.3;
  return r < heart ? 'heart' : r < heart + bubble ? 'bubble' : 'bow';
}

function useItem(w: World, r: Racer) {
  const it = r.item;
  if (!it || r.finishMs !== null) return;
  r.item = null;
  const st = stats(r.kart);
  if (it === 'heart') { r.boostT = Math.max(r.boostT, 2.2 + 0.15 * (st.boost - 3)); w.events.push({ e: 'boost', id: r.id }); }
  else if (it === 'bubble') { r.shieldT = SHIELD_S; w.events.push({ e: 'shield', id: r.id }); }
  else {
    const peel: Peel = { key: `${r.id}:${++w.peelSeq}`, d: ((r.d - 95) % w.track.length + w.track.length) % w.track.length, x: r.x, by: r.id };
    w.peels.push(peel);
    w.events.push({ e: 'peel', id: r.id, peel });
  }
}

/** Distance from a to b along the loop, in (-L/2, L/2]. */
const loopDelta = (a: number, b: number, L: number) => { let d = (b - a) % L; if (d > L / 2) d -= L; if (d <= -L / 2) d += L; return d; };

/** The computer's hands on the wheel (also drives you after the finish line). */
function autopilot(w: World, r: Racer, dt: number, vmax: number): Input {
  const ai = r.ai, t = w.track;
  ai.laneT -= dt;
  if (ai.laneT <= 0) { ai.lane = (ai.rnd() - 0.5) * 380; ai.laneT = 2 + ai.rnd() * 3; }
  const ahead = curveAt(t, r.d + 700), here = curveAt(t, r.d);
  let target = ai.lane * (1 - Math.min(1, Math.abs(ahead))) + ahead * 170;
  // see a bow on the road ahead? go round it (mostly)
  for (const p of w.peels) {
    const dd = loopDelta(r.d % t.length, p.d, t.length);
    if (dd > 0 && dd < 750 && Math.abs(p.x - r.x) < 240) {
      const k = p.key.length + Math.floor(p.d);
      if (ai.dodge !== k) ai.dodge = ai.rnd() < (r.bot?.skill ?? 0.95) - 0.15 ? k : -k;
      if (ai.dodge === k) target = p.x + (r.x >= p.x ? 1 : -1) * 330;
    }
  }
  // a kart just ahead: go round it on the roomier side
  for (const o of w.racers) {
    if (o === r || o.left) continue;
    const dd = o.d - r.d;
    if (dd > 0 && dd < 420 && Math.abs(o.x - r.x) < 250 && r.v >= o.v * 0.97) { target = o.x + (o.x > 0 ? -1 : 1) * 290; break; }
  }
  target = Math.max(-RW + 90, Math.min(RW - 90, target));
  const rate = STEER * (0.3 + 0.7 * Math.min(1, r.v / vmax));
  const pull = (here * CENT * (r.v / vmax) ** 2) / rate;
  const steer = Math.max(-1, Math.min(1, (target - r.x) / 110 + pull));
  // items, sparingly
  let item = false;
  if (r.item && r.finishMs === null) {
    ai.itemT -= dt;
    if (r.item === 'bubble' && ai.itemT < 1.5) item = true;
    else if (r.item === 'heart' && ai.itemT <= 0) item = true;
    else if (r.item === 'bow' && (ai.itemT <= -6 || (ai.itemT <= 0 && w.racers.some((o) => o !== r && !o.left && r.d - o.d > 0 && r.d - o.d < 800)))) item = true;
  }
  return { steer, drift: false, item, brake: false };
}

/** One step of the race clock for every kart this phone drives. `me` is your input (null while you can't drive). */
export function step(w: World, dt: number, meId: string | null, me: Input | null) {
  w.time += dt * 1000;
  const L = w.track.length, places = standings(w), n = w.racers.length;
  const meR = w.rubber ? w.racers.find((r) => r.id === w.rubber) : null;
  for (const r of w.racers) {
    if (!r.local || r.left) continue;
    const st = stats(r.kart);
    let vmax = vmaxOf(r.kart);
    const mine = r.id === meId && r.finishMs === null;
    if (r.bot) {
      vmax *= r.bot.skill;
      if (meR && meR.finishMs === null) vmax *= 1 - Math.max(-1, Math.min(1, (r.d - meR.d) / 3500)) * 0.1;
    }
    if (r.finishMs !== null) vmax *= 0.6;
    const inp = mine && me ? me : autopilot(w, r, dt, vmax);
    if (r.id === meId && r.finishMs !== null) r.item = null;

    // drifting: hold DRIFT while turning; let go for a mini-boost (longer drift, bigger boost)
    if (mine) {
      if (!r.drift && inp.drift && Math.abs(inp.steer) > 0.3 && r.v > vmax * 0.45 && r.spinT <= 0) { r.drift = inp.steer < 0 ? -1 : 1; r.charge = 0; }
      if (r.drift && (!inp.drift || r.v < vmax * 0.35 || r.spinT > 0)) {
        if (r.charge > 0.4 && r.spinT <= 0) {
          // a longer drift gives a bigger boost; a second drift within 2 s chains onto it for even more
          const link = r.chain > 0 ? 0.4 : 0;
          r.boostT = Math.max(r.boostT, (0.5 + Math.min(r.charge, 2.4) * 0.55 + link) * (1 + 0.1 * (st.boost - 3)));
          r.chain = 2; w.events.push({ e: 'driftBoost', id: r.id });
        }
        r.drift = 0; r.charge = 0;
      }
    } else r.drift = 0;
    if (inp.item) useItem(w, r);

    // speed
    const grass = Math.abs(r.x) > RW + 110; // a forgiving shoulder: you're only 'on the grass' well past the edge
    let target = vmax * (grass ? 0.62 + 0.03 * (st.grip - 3) : 1);
    if (r.boostT > 0) { target = Math.max(target, vmax * (1.6 + 0.05 * (st.boost - 3))); r.boostT = Math.max(0, r.boostT - dt); }
    r.chain = Math.max(0, r.chain - dt);
    // slipstream: tucked in close behind a kart ahead, you gain speed (pull out to pass)
    if (r.boostT <= 0 && r.v > vmax * 0.7) {
      for (const o of w.racers) {
        if (o === r || o.left) continue;
        const gap = loopDelta(r.d, o.d, L);
        if (gap > 20 && gap < 260 && Math.abs(o.x - r.x) < 90) { target = Math.max(target, vmax * 1.12); break; }
      }
    }
    if (r.spinT > 0) { target = vmax * 0.25; r.spinT = Math.max(0, r.spinT - dt); }
    if (inp.brake) target = Math.min(target, r.v * 0.5);
    if (w.time < 0) {
      target = 0;
      // rocket start: holding DRIFT as the countdown hits GO fires you off the line; too early and it fizzles
      if (inp.drift && w.time > -600) r.rocket = 1; else if (inp.drift) r.rocket = 0;
    } else if (r.rocket === 1) { r.rocket = 2; r.boostT = Math.max(r.boostT, 1.4); w.events.push({ e: 'boost', id: r.id }); }
    if (r.v < target) r.v = Math.min(target, r.v + ACC * (r.boostT > 0 ? 2.4 : 1) * (1 - 0.5 * (r.v / vmax)) * dt);
    else r.v = Math.max(target, r.v - (grass ? DEC_GRASS : DEC) * dt);

    // steering and the pull of the bend
    const c = curveAt(w.track, r.d), rate = STEER * (0.3 + 0.7 * Math.min(1, r.v / vmax)) * (1 + 0.04 * (st.grip - 3));
    r.x -= c * (CENT - 15 * (st.grip - 3)) * (r.v / vmax) ** 2 * dt * (r.drift ? 0.55 : 1);
    if (r.spinT <= 0) {
      if (r.drift) { r.x += (r.drift * 0.5 + inp.steer * 0.45) * rate * dt; r.charge += dt; }
      else r.x += inp.steer * rate * dt;
    }
    r.x = Math.max(-RW * 2.3, Math.min(RW * 2.3, r.x));
    r.steer = inp.steer;
    r.shieldT = Math.max(0, r.shieldT - dt);
    r.bumpT = Math.max(0, r.bumpT - dt);

    const before = r.d;
    r.d += r.v * dt;
    r.frame = r.spinT > 0 ? (Math.floor(r.spinT * 12) % 2 ? 1 : 2) : r.drift ? (r.drift < 0 ? 3 : 4) : inp.steer < -0.2 ? 1 : inp.steer > 0.2 ? 2 : 0;

    // laps and the finish
    if (Math.floor(r.d / L) > Math.floor(before / L) && r.d >= L && r.finishMs === null) {
      r.laps.push(w.time - r.lapStart);
      r.lapStart = w.time;
      if (r.laps.length >= LAPS) { r.finishMs = w.time; r.boostT = 0; r.drift = 0; w.events.push({ e: 'finish', id: r.id }); }
      else w.events.push({ e: 'lap', id: r.id });
    }

    hits(w, r, vmax, places.indexOf(r) + 1, n);
  }
}

function hits(w: World, r: Racer, vmax: number, place: number, count: number) {
  const t = w.track, L = t.length, pos = ((r.d % L) + L) % L;
  // bows on the road
  for (let i = w.peels.length - 1; i >= 0; i--) {
    const p = w.peels[i];
    if (Math.abs(loopDelta(pos, p.d, L)) < 45 && Math.abs(p.x - r.x) < 150) {
      w.peels.splice(i, 1);
      w.events.push({ e: 'peelHit', id: r.id, key: p.key });
      if (r.shieldT > 0) { r.shieldT = 0; w.events.push({ e: 'pop', id: r.id }); }
      else { r.spinT = 1.1; r.v *= 0.55; r.drift = 0; w.events.push({ e: 'spin', id: r.id }); }
    }
  }
  // gift boxes
  t.boxRows.forEach((seg, row) => {
    const dd = loopDelta(pos, seg * SEG, L);
    if (Math.abs(dd) > 40) return;
    BOX_X.forEach((bx, i) => {
      if (w.boxes[row][i] > w.time || Math.abs(bx - r.x) > 125) return;
      w.boxes[row][i] = w.time + BOX_RESPAWN;
      if (r.item || r.finishMs !== null) return;
      if (r.bot && r.ai.rnd() > 0.55) return; // the computer racers only sometimes pick one up
      r.item = rollItem(place, count, w.rnd());
      r.ai.itemT = 1 + r.ai.rnd() * 3;
      w.events.push({ e: 'pickup', id: r.id });
    });
  });
  // other karts: a nudge apart, and the one behind loses a little speed
  for (const o of w.racers) {
    if (o === r || o.left) continue;
    const dd = o.d - r.d, dx = o.x - r.x;
    if (Math.abs(dd) < 70 && Math.abs(dx) < 225) {
      r.x -= Math.sign(dx || 1) * (225 - Math.abs(dx)) * 0.5;
      if (dd > 0 && r.v > o.v) r.v = Math.max(o.v * 0.9, r.v * 0.85);
      if (r.bumpT <= 0) { r.bumpT = 0.5; w.events.push({ e: 'bump', id: r.id }); }
    }
  }
  // driving into the scenery
  if (Math.abs(r.x) > RW * 1.15) {
    const ps = t.props[segAt(t, r.d)];
    if (ps) for (const p of ps) {
      if (p.kind !== 'side') continue;
      if (Math.abs(r.x - p.x) < 150) {
        r.v = Math.min(r.v, vmax * 0.2);
        r.x += r.x > p.x ? 60 : -60;
        if (r.bumpT <= 0) { r.bumpT = 0.5; w.events.push({ e: 'bump', id: r.id }); }
      }
    }
  }
}

/** Remote racers' peels and hits (live): add a dropped bow / take one away. */
export function addPeel(w: World, p: Peel) { if (!w.peels.some((q) => q.key === p.key)) w.peels.push(p); }
export function removePeel(w: World, key: string) { const i = w.peels.findIndex((q) => q.key === key); if (i >= 0) w.peels.splice(i, 1); }
