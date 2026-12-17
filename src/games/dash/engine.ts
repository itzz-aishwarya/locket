// Petal Dash's rules: a tile level parsed from its text map, the hero's Mario-like physics (acceleration, variable jump,
// coyote time, jump buffering), enemies (three roles: a flier, a walker, a hopper; each world draws its own creatures), gift blocks, power-ups,
// checkpoints, the world boss (same fight, each world's own creature) and the camera.
// Pure logic (no DOM), stepped at a fixed rate, so it can also be simulated headless to check that levels are playable.
import type { World } from './assets';

export const T = 16; // tile size, art px
export const ROWS = 12; // level height in tiles (192 px; the view is 195 px tall)
export const VIEW_H = 195;
export const OY = VIEW_H - ROWS * T; // the level's top row starts 3 px below the top of the view

// ---------- tiles ----------
export const E = 0, GROUND = 1, FLOAT = 2, ONEWAY = 3, BLOCK = 4, GIFT = 5, GIFT_EMPTY = 6, HAZARD = 7, LIQUID_TOP = 8, LIQUID = 9;
const SOLID = new Set([GROUND, FLOAT, BLOCK, GIFT, GIFT_EMPTY]);
export type GiftKind = 'heart' | 'wand' | 'umbrella' | 'life' | 'star';
export type DecorKind = 'tuft' | 'flower' | 'decor' | 'tall' | 'big' | 'signpost' | 'fence' | 'bush';
export type EnemyKind = 'bee' | 'lemon' | 'frog';

export type LevelDef = { id: string; world: World; name: string; par: number; map: string[]; boss?: { name: string; hp: number } };
export type Level = {
  def: LevelDef;
  cols: number;
  tiles: Uint8Array; // cols × ROWS
  gifts: Map<number, GiftKind>; // tile index → what the gift block holds
  decor: { kind: DecorKind; col: number; row: number; v: number }[];
  hearts: { x: number; y: number }[]; // top-left of a 12 × 12 heart
  lockets: { x: number; y: number }[]; // top-left of a 16 × 16 locket
  enemies: { kind: EnemyKind; x: number; y: number }[];
  checkpoints: { x: number; y: number }[]; // the cell's bottom-left
  goal: { x: number; y: number }; // the cell's bottom-left (the flag's pole is at x + 8)
  castle: { x: number; y: number }; // the castle's bottom-left (H in the map; by default a few tiles past the pole)
  start: { x: number; y: number }; // feet position
  arena: number | null; // boss levels: the arena's left edge (px)
};

const DECOR_CH: Record<string, DecorKind> = { t: 'tuft', o: 'flower', d: 'decor', T: 'tall', D: 'big', S: 'signpost', F: 'fence', u: 'bush' };
const GIFT_CH: Record<string, GiftKind> = { '?': 'heart', W: 'wand', U: 'umbrella', '+': 'life', '*': 'star' };
const ENEMY_CH: Record<string, EnemyKind> = { b: 'bee', l: 'lemon', f: 'frog' };

export function parseLevel(def: LevelDef): Level {
  const rows = def.map;
  if (rows.length !== ROWS) throw new Error(`${def.id}: ${rows.length} rows`);
  const cols = Math.max(...rows.map((r) => r.length));
  const tiles = new Uint8Array(cols * ROWS);
  const lv: Level = { def, cols, tiles, gifts: new Map(), decor: [], hearts: [], lockets: [], enemies: [], checkpoints: [], goal: { x: (cols - 4) * T, y: 9 * T }, castle: { x: -1, y: 9 * T }, start: { x: 2 * T, y: 9 * T }, arena: null };
  const ch = (c: number, r: number) => (r >= 0 && r < ROWS ? rows[r][c] ?? '.' : '.');
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < cols; c++) {
      const k = ch(c, r), i = r * cols + c, x = c * T, y = r * T;
      if (k === '#') tiles[i] = GROUND;
      else if (k === '=') tiles[i] = FLOAT;
      else if (k === '-') tiles[i] = ONEWAY;
      else if (k === 'B') tiles[i] = BLOCK;
      else if (k === '^') tiles[i] = HAZARD;
      else if (k === '~') tiles[i] = ch(c, r - 1) === '~' ? LIQUID : LIQUID_TOP;
      else if (GIFT_CH[k]) { tiles[i] = GIFT; lv.gifts.set(i, GIFT_CH[k]); }
      else if (k === 'h') lv.hearts.push({ x: x + 2, y: y + 2 });
      else if (k === 'L') lv.lockets.push({ x, y });
      else if (ENEMY_CH[k]) lv.enemies.push({ kind: ENEMY_CH[k], x, y });
      else if (k === 'C') lv.checkpoints.push({ x, y: y + T });
      else if (k === 'G') lv.goal = { x, y: y + T };
      else if (k === 'P') lv.start = { x: x + 1, y: y + T };
      else if (k === 'K') lv.arena = x;
      else if (k === 'H') lv.castle = { x, y: y + T };
      else if (DECOR_CH[k]) lv.decor.push({ kind: DECOR_CH[k], col: c, row: r, v: (c * 7 + r * 3) % 12 });
    }
  }
  if (lv.castle.x < 0) lv.castle = { x: lv.goal.x + 7 * T, y: lv.goal.y };
  return lv;
}

export const tileAt = (lv: Level, tiles: Uint8Array, c: number, r: number) => {
  if (c < 0 || c >= lv.cols) return r >= 0 && r < ROWS ? tiles[r * lv.cols + (c < 0 ? 0 : lv.cols - 1)] === GROUND ? GROUND : E : E;
  if (r < 0) return E;
  if (r >= ROWS) return E; // pits are open at the bottom
  return tiles[r * lv.cols + c];
};

// ---------- tuning (px, px/s, px/s²) ----------
export const HW = 14, HH = 40; // the hero's box
// Tuned forgiving (decision 84): a run-and-jump player died in every level before. A slightly higher, longer jump turns
// exact gaps into comfortable ones, generous coyote time saves late jumps off ledges, and 5 life-hearts absorb mistakes.
const RUN = 130, ACC = 820, TURN = 1700, DEC = 1100, AIR_ACC = 640, AIR_DEC = 260;
const JUMP = 410, DJUMP = 350, G_UP = 950, G_DOWN = 1450, G_CUT = 2700, TERMINAL = 400, FLOAT_FALL = 42;
const COYOTE = 0.2, BUFFER = 0.15, INV = 1.8, STOMP = 250, STOMP_HI = 370;
export const LIFE_MAX = 6, LIVES = 5, HEARTS_PER_LIFE = 25;

export type Input = { left: boolean; right: boolean; jump: boolean; jumpPressed: boolean; fire?: boolean };
/** The flagpole reaches up to here (world y): leap onto it anywhere along its height (decision 103). */
export const POLE_TOP = T;
export type Power = 'none' | 'wand' | 'umbrella' | 'shot';
export type Hero = {
  x: number; y: number; vx: number; vy: number; face: 1 | -1;
  onGround: boolean; coyote: number; buffer: number; jumping: boolean; extra: number;
  power: Power; inv: number; floating: boolean; dead: number; run: number; landT: number; wasGround: boolean; cool: number;
};
export type Enemy = { kind: EnemyKind; x: number; y: number; vx: number; vy: number; x0: number; y0: number; t: number; dir: 1 | -1; alive: boolean; onGround: boolean; state: number; timer: number; awake: boolean };
export type Pickup = { x: number; y: number; got: boolean };
export type PowerItem = { kind: GiftKind; x: number; y: number; t: number; got: boolean; fy: number; vy: number; rest: boolean }; // fy/vy: where it is as it pops and falls
export type Fx = { kind: 'puff' | 'sparkle' | 'dust' | 'pop' | 'splash' | 'petal' | 'love'; x: number; y: number; vx: number; vy: number; t: number; life: number; c?: string };
export type Shot = { kind: 'drop' | 'bolt'; x: number; y: number; vy: number; alive: boolean };
/** Your own shots with the Star Shot power: little stars that bounce along the ground (decision 103). */
export type Star = { x: number; y: number; vx: number; vy: number; t: number; alive: boolean };
/** The finish (decision 103): slide down the pole with the flag, walk into the castle, come back out with your prince or princess. */
export type WinStage = 'slide' | 'hop' | 'walk' | 'inside' | 'out' | 'meet' | 'done';
export type Win = { stage: WinStage; t: number; flagY: number; grab: number; bursts: number; burstT: number; mate: { x: number; vx: number; run: number } };
export type Boss = { x: number; y: number; hp: number; max: number; name: string; state: 'wait' | 'enter' | 'hover' | 'dip' | 'rise' | 'hurt' | 'down' | 'gone'; st: number; t: number; inv: number; dropT: number; boltT: number; vx: number };
export type Ev = 'jump' | 'djump' | 'heart' | 'locket' | 'stomp' | 'hurt' | 'die' | 'bump' | 'gift' | 'power' | 'checkpoint' | 'clear' | 'over' | 'life' | 'bossHit' | 'bossDown' | 'arena' | 'land' | 'shoot' | 'door' | 'meet' | 'home';

export type Run = {
  lv: Level; tiles: Uint8Array; gifts: Map<number, GiftKind>; bumped: Map<number, number>;
  hero: Hero; enemies: Enemy[]; hearts: Pickup[]; lockets: Pickup[]; items: PowerItem[]; fx: Fx[]; shots: Shot[]; stars: Star[]; boss: Boss | null; win: Win | null;
  lives: number; heartsGot: number; heartsTotal: number; time: number; clock: number;
  check: { x: number; y: number }; checks: boolean[];
  camX: number; look: number; viewW: number; arenaLock: boolean; goalOn: boolean;
  cleared: number; over: number; shake: number; events: Ev[]; seed: number;
};

export function newRun(lv: Level): Run {
  const giftHearts = [...lv.gifts.values()].filter((g) => g === 'heart').length;
  const r: Run = {
    lv, tiles: lv.tiles.slice(), gifts: new Map(lv.gifts), bumped: new Map(),
    hero: newHero(lv.start.x, lv.start.y),
    enemies: lv.enemies.map((e) => ({ kind: e.kind, x: e.x + 2, y: e.y + 4, vx: 0, vy: 0, x0: e.x + 2, y0: e.y + 4, t: (e.x % 97) / 10, dir: -1, alive: true, onGround: false, state: 0, timer: 1 + (e.x % 50) / 50, awake: false })),
    hearts: lv.hearts.map((h) => ({ ...h, got: false })),
    lockets: lv.lockets.map((h) => ({ ...h, got: false })),
    items: [], fx: [], shots: [], stars: [], win: null,
    boss: lv.def.boss ? { x: 0, y: -80, hp: lv.def.boss.hp, max: lv.def.boss.hp, name: lv.def.boss.name, state: 'wait', st: 0, t: 0, inv: 0, dropT: 1, boltT: 2.5, vx: 0 } : null,
    lives: LIVES, heartsGot: 0, heartsTotal: lv.hearts.length + giftHearts, time: 0, clock: 0,
    check: { ...lv.start }, checks: lv.checkpoints.map(() => false),
    camX: 0, look: 0, viewW: 422, arenaLock: false, goalOn: !lv.def.boss,
    cleared: 0, over: 0, shake: 0, events: [], seed: 12345,
  };
  r.camX = clampCam(r, r.hero.x + HW / 2 - r.viewW / 2);
  return r;
}

const newHero = (x: number, y: number): Hero => ({ x, y: y - HH, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, buffer: 0, jumping: false, extra: 0, power: 'none', inv: 0, floating: false, dead: 0, run: 0, landT: 0, wasGround: true, cool: 0 });

const approach = (v: number, to: number, d: number) => (v < to ? Math.min(to, v + d) : Math.max(to, v - d));
const rnd = (r: Run) => ((r.seed = (r.seed * 16807) % 2147483647) - 1) / 2147483646;
const overlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

/** The solid part of a tile (floating platforms are only their top 12 px). */
function solidRect(k: number): [number, number] | null {
  if (k === FLOAT) return [0, 12];
  return SOLID.has(k) ? [0, T] : null;
}

// ---------- the hero's movement and collisions (also used by the level checker) ----------
export type MoveResult = { died: boolean; bumped: number[] };

export function moveHero(r: Run, inp: Input, dt: number, out: MoveResult = { died: false, bumped: [] }): MoveResult {
  const h = r.hero, lv = r.lv;
  const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  const ground = h.onGround;
  // running: accelerate, turn quickly, slide to a stop
  if (dir) {
    const turning = h.vx !== 0 && Math.sign(h.vx) !== dir;
    h.vx = approach(h.vx, dir * RUN, (ground ? (turning ? TURN : ACC) : AIR_ACC) * dt);
    h.face = dir as 1 | -1;
  } else h.vx = approach(h.vx, 0, (ground ? DEC : AIR_DEC) * dt);

  // jumping: buffered presses, coyote time after leaving a ledge, the wand's second jump
  if (inp.jumpPressed) h.buffer = BUFFER; else h.buffer = Math.max(0, h.buffer - dt);
  if (ground) { h.coyote = COYOTE; h.extra = h.power === 'wand' ? 1 : 0; } else h.coyote = Math.max(0, h.coyote - dt);
  if (h.buffer > 0 && h.coyote > 0) {
    h.vy = -JUMP; h.coyote = 0; h.buffer = 0; h.onGround = false; h.jumping = true;
    r.events.push('jump');
  } else if (inp.jumpPressed && !ground && h.extra > 0 && h.coyote <= 0) {
    h.extra--; h.vy = -DJUMP; h.buffer = 0; h.jumping = true;
    r.events.push('djump');
    for (let i = 0; i < 6; i++) r.fx.push({ kind: 'sparkle', x: h.x + HW / 2 + (i - 2.5) * 4, y: h.y + HH - 2, vx: (i - 2.5) * 14, vy: 30 + (i % 2) * 20, t: 0, life: 0.4 });
  }

  // gravity: lighter while rising with jump held (variable height), heavier falling; the umbrella floats
  const g = h.vy < 0 ? (inp.jump && h.jumping ? G_UP : G_CUT) : G_DOWN;
  h.vy += g * dt;
  h.floating = h.power === 'umbrella' && !ground && h.vy > 0 && inp.jump;
  const term = h.floating ? FLOAT_FALL : TERMINAL;
  if (h.vy > term) h.vy = h.floating ? approach(h.vy, term, 2400 * dt) : term;
  if (h.vy >= 0) h.jumping = false;

  // horizontal move
  h.x += h.vx * dt;
  const minX = r.arenaLock && lv.arena !== null ? lv.arena : 0;
  if (h.x < minX) { h.x = minX; h.vx = Math.max(0, h.vx); }
  if (h.x + HW > lv.cols * T) { h.x = lv.cols * T - HW; h.vx = Math.min(0, h.vx); }
  {
    const r0 = Math.floor(h.y / T), r1 = Math.floor((h.y + HH - 0.01) / T);
    const c0 = Math.floor(h.x / T), c1 = Math.floor((h.x + HW - 0.01) / T);
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const sr = solidRect(tileAt(lv, r.tiles, cx, cy));
      if (!sr || !overlap(h.x, h.y, HW, HH, cx * T, cy * T + sr[0], T, sr[1] - sr[0])) continue;
      if (h.vx > 0 || (h.vx === 0 && h.x + HW / 2 < cx * T + T / 2)) h.x = cx * T - HW; else h.x = cx * T + T;
      h.vx = 0;
    }
  }

  // vertical move
  const prevBottom = h.y + HH;
  h.y += h.vy * dt;
  h.onGround = false;
  {
    const r0 = Math.floor(h.y / T), r1 = Math.floor((h.y + HH - 0.01) / T);
    const c0 = Math.floor(h.x / T), c1 = Math.floor((h.x + HW - 0.01) / T);
    if (h.vy >= 0) {
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
        const k = tileAt(lv, r.tiles, cx, cy), sr = solidRect(k);
        const top = cy * T + (sr ? sr[0] : 0);
        if (sr ? overlap(h.x, h.y, HW, HH, cx * T, top, T, sr[1] - sr[0]) : k === ONEWAY && prevBottom <= top + 0.5 && h.y + HH > top) {
          h.y = top - HH; h.vy = 0; h.onGround = true;
        }
      }
    } else {
      const hits: number[] = [];
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
        const sr = solidRect(tileAt(lv, r.tiles, cx, cy));
        if (sr && overlap(h.x, h.y, HW, HH, cx * T, cy * T + sr[0], T, sr[1] - sr[0])) hits.push(cx, cy);
      }
      if (hits.length) {
        // corner correction: barely clipping a block's edge slides you past it instead of stopping the jump
        let nudged = false;
        if (hits.length === 2) {
          const cx = hits[0], left = cx * T, right = left + T;
          const overL = h.x + HW - left, overR = right - h.x;
          const tryX = overL <= 5 ? left - HW : overR <= 5 ? right : null;
          if (tryX !== null && !boxHitsSolid(r, tryX, h.y)) { h.x = tryX; nudged = true; }
        }
        if (!nudged) {
          let best = -1, bd = 1e9;
          for (let i = 0; i < hits.length; i += 2) {
            const d = Math.abs(hits[i] * T + T / 2 - (h.x + HW / 2));
            if (d < bd) { bd = d; best = i; }
            h.y = Math.max(h.y, hits[i + 1] * T + (solidRect(tileAt(lv, r.tiles, hits[i], hits[i + 1]))?.[1] ?? T));
          }
          h.vy = 0; h.jumping = false;
          out.bumped.push(hits[best], hits[best + 1]);
        }
      }
    }
  }

  // thorns, syrup / jam / tea / pond, and falling out of the level
  {
    const r0 = Math.floor(h.y / T), r1 = Math.floor((h.y + HH - 0.01) / T);
    const c0 = Math.floor(h.x / T), c1 = Math.floor((h.x + HW - 0.01) / T);
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const k = tileAt(lv, r.tiles, cx, cy);
      if (k === HAZARD && overlap(h.x + 1, h.y, HW - 2, HH, cx * T + 3, cy * T + 6, 10, 10)) out.died = true;
      if ((k === LIQUID_TOP && h.y + HH > cy * T + 8) || k === LIQUID) out.died = true;
    }
    if (h.y > ROWS * T + 8) out.died = true;
  }
  return out;
}

function boxHitsSolid(r: Run, x: number, y: number) {
  const r0 = Math.floor(y / T), r1 = Math.floor((y + HH - 0.01) / T), c0 = Math.floor(x / T), c1 = Math.floor((x + HW - 0.01) / T);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
    const sr = solidRect(tileAt(r.lv, r.tiles, cx, cy));
    if (sr && overlap(x, y, HW, HH, cx * T, cy * T + sr[0], T, sr[1] - sr[0])) return true;
  }
  return false;
}

// ---------- one fixed step of the whole game ----------
export const DT = 1 / 120;

export function step(r: Run, inp: Input, dt = DT) {
  r.clock += dt;
  const h = r.hero;
  if (r.over > 0) { r.over += dt; tickFx(r, dt); return; }
  if (r.cleared > 0) {
    r.cleared += dt;
    tickWin(r, dt);
    tickFx(r, dt);
    camera(r, dt);
    return;
  }
  if (h.dead > 0) {
    h.dead -= dt;
    if (h.dead <= 0) {
      if (r.lives <= 0) { r.over = dt; r.events.push('over'); } else respawn(r);
    }
    tickFx(r, dt); tickEnemies(r, dt); tickBoss(r, dt); camera(r, dt);
    return;
  }
  r.time += dt;
  if (h.inv > 0) h.inv -= dt;

  const prevBottom = h.y + HH, wasGround = h.onGround;
  const res = moveHero(r, inp, dt);
  if (h.onGround && !wasGround) {
    h.landT = 0.12;
    r.events.push('land');
    r.fx.push({ kind: 'dust', x: h.x - 4, y: h.y + HH - 8, vx: -12, vy: 0, t: 0, life: 0.18 }, { kind: 'dust', x: h.x + HW - 4, y: h.y + HH - 8, vx: 12, vy: 0, t: 0, life: 0.18 });
  }
  if (h.landT > 0) h.landT -= dt;
  h.run += Math.abs(h.vx) * dt;
  // a puff of dust when turning on the spot
  if (h.onGround && Math.abs(h.vx) > 60 && Math.sign(h.vx) !== h.face && rnd(r) < 0.2) r.fx.push({ kind: 'dust', x: h.x + HW / 2 - 4, y: h.y + HH - 8, vx: 0, vy: -6, t: 0, life: 0.18 });
  // the wand leaves a sparkle trail
  if (h.cool > 0) h.cool -= dt;
  if (h.power === 'shot' && inp.fire && h.cool <= 0 && r.stars.filter((s) => s.alive).length < 2) shoot(r);
  if (h.power === 'wand' && !h.onGround && rnd(r) < 0.35) r.fx.push({ kind: 'sparkle', x: h.x + HW / 2 - 4 - h.face * 8 + (rnd(r) - 0.5) * 10, y: h.y + 14 + rnd(r) * 20, vx: 0, vy: 8, t: 0, life: 0.28 });
  for (let i = 0; i < res.bumped.length; i += 2) bump(r, res.bumped[i], res.bumped[i + 1]);
  if (res.died) { die(r); return; }

  collect(r);
  tickItems(r, dt);
  tickEnemies(r, dt);
  hitEnemies(r, prevBottom, inp);
  tickBoss(r, dt, prevBottom, inp);
  tickShots(r, dt);
  tickStars(r, dt);
  checkpoints(r);
  // the flagpole: its whole column counts, from the ground up past the top, so you can leap onto it anywhere
  if (r.goalOn) {
    const gx = r.lv.goal.x + 6;
    if (overlap(h.x, h.y, HW, HH, gx, -400, 4, r.lv.goal.y + 400)) grabPole(r);
  }
  tickFx(r, dt);
  camera(r, dt);
}

function respawn(r: Run) {
  const h = r.hero;
  Object.assign(h, newHero(r.check.x, r.check.y));
  h.inv = INV;
  r.shots.length = 0;
  r.stars.length = 0;
  r.camX = clampCam(r, h.x + HW / 2 - r.viewW / 2);
}

function die(r: Run) {
  const h = r.hero;
  if (h.dead > 0 || r.cleared) return;
  r.lives--;
  h.dead = 0.9;
  h.vx = h.vy = 0;
  r.shake = 0.25;
  r.events.push('die');
  r.fx.push({ kind: 'puff', x: h.x + HW / 2 - 8, y: Math.min(h.y + HH / 2, ROWS * T - 16) - 8, vx: 0, vy: -10, t: 0, life: 0.3 });
}

function hurt(r: Run, fromX: number) {
  const h = r.hero;
  if (h.inv > 0 || h.dead > 0 || r.cleared) return;
  r.shake = 0.2;
  if (h.power !== 'none') { h.power = 'none'; h.inv = INV; r.events.push('hurt'); }
  else {
    r.lives--;
    r.events.push('hurt');
    if (r.lives <= 0) { die(r); r.lives = 0; return; }
    h.inv = INV;
  }
  h.vx = (h.x + HW / 2 < fromX ? -1 : 1) * 110;
  h.vy = -170;
  h.jumping = false;
}

function bump(r: Run, cx: number, cy: number) {
  const i = cy * r.lv.cols + cx, k = r.tiles[i];
  if (k !== GIFT && k !== BLOCK && k !== GIFT_EMPTY) return;
  r.bumped.set(i, 0.16);
  r.events.push('bump');
  // enemies standing on a bumped block are knocked out
  for (const e of r.enemies) if (e.alive && e.kind !== 'bee' && overlap(e.x, e.y + 10, 12, 4, cx * T, cy * T - 2, T, 4)) defeat(r, e);
  if (k !== GIFT) return;
  r.tiles[i] = GIFT_EMPTY;
  const what = r.gifts.get(i) ?? 'heart';
  if (what === 'heart') {
    r.heartsGot++;
    r.events.push('heart');
    gotHeart(r);
    r.fx.push({ kind: 'pop', x: cx * T + 2, y: cy * T - 12, vx: 0, vy: -150, t: 0, life: 0.45 });
  } else {
    r.items.push({ kind: what, x: cx * T, y: cy * T, t: 0, got: false, fy: cy * T, vy: -170, rest: false }); // springs up, then falls to you
    r.events.push('gift');
  }
}

function gotHeart(r: Run) {
  if (r.heartsGot > 0 && r.heartsGot % HEARTS_PER_LIFE === 0 && r.lives < LIFE_MAX) { r.lives++; r.events.push('life'); }
}

function collect(r: Run) {
  const h = r.hero;
  for (const p of r.hearts) {
    if (p.got || !overlap(h.x - 1, h.y, HW + 2, HH, p.x + 1, p.y + 1, 10, 10)) continue;
    p.got = true; r.heartsGot++; r.events.push('heart'); gotHeart(r);
    r.fx.push({ kind: 'sparkle', x: p.x + 2, y: p.y + 2, vx: 0, vy: -20, t: 0, life: 0.28 });
  }
  r.lockets.forEach((p) => {
    if (p.got || !overlap(h.x - 1, h.y, HW + 2, HH, p.x + 2, p.y + 1, 12, 14)) return;
    p.got = true; r.events.push('locket');
    for (let k = 0; k < 6; k++) r.fx.push({ kind: 'sparkle', x: p.x + 4, y: p.y + 4, vx: Math.cos(k) * 50, vy: Math.sin(k) * 50, t: 0, life: 0.4 });
  });
}

function tickItems(r: Run, dt: number) {
  const h = r.hero, lv = r.lv;
  for (const it of r.items) {
    if (it.got) continue;
    it.t += dt;
    // A popped power-up springs up out of its block, then falls and lands on the nearest solid below (usually the ground
    // beside you), so it always comes down to where a thumb can reach it; then it sits there and bobs.
    if (!it.rest) {
      it.vy = Math.min(TERMINAL, it.vy + 900 * dt);
      const ny = it.fy + it.vy * dt;
      const c = Math.floor((it.x + T / 2) / T);
      if (it.vy > 0) {
        const r0 = Math.floor((it.fy + T) / T), r1 = Math.floor((ny + T) / T);
        let hit = -1;
        for (let rr = Math.max(0, r0); rr <= r1 && rr < ROWS; rr++) { const k = tileAt(lv, r.tiles, c, rr); if (SOLID.has(k) || k === ONEWAY) { hit = rr; break; } }
        if (hit >= 0 && hit * T >= it.fy + T - 0.01) { it.fy = hit * T - T; it.vy = 0; it.rest = true; it.t = 0; } else it.fy = ny;
        if (!it.rest && it.fy > ROWS * T + 40) { it.got = true; continue; } // fell out of the level: gone
      } else it.fy = ny;
    }
    const y = itemY(it);
    if (it.t > 0.2 && overlap(h.x, h.y, HW, HH, it.x + 2, y + 2, 12, 12)) {
      it.got = true;
      if (it.kind === 'life') { if (r.lives < LIFE_MAX) r.lives++; r.events.push('life'); }
      else { h.power = it.kind === 'wand' ? 'wand' : it.kind === 'star' ? 'shot' : 'umbrella'; if (h.power === 'wand') h.extra = 1; }
      r.events.push('power');
      for (let k = 0; k < 8; k++) r.fx.push({ kind: 'sparkle', x: it.x + 4, y: y + 4, vx: Math.cos(k * 0.8) * 60, vy: Math.sin(k * 0.8) * 60, t: 0, life: 0.45 });
    }
  }
}
/** Where a popped power-up is drawn: wherever it has popped/fallen to, bobbing once it has landed. */
export const itemY = (it: PowerItem) => it.fy + (it.rest ? Math.sin(it.t * 4) * 1.5 : 0);

// ---------- enemies ----------
const ENEMY_W = 12, ENEMY_H = 12;

function enemySolid(r: Run, x: number, y: number) {
  const c0 = Math.floor(x / T), c1 = Math.floor((x + ENEMY_W - 0.01) / T), r0 = Math.floor(y / T), r1 = Math.floor((y + ENEMY_H - 0.01) / T);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) if (solidRect(tileAt(r.lv, r.tiles, cx, cy))) return true;
  return false;
}
const standable = (k: number) => SOLID.has(k) || k === ONEWAY;

function tickEnemies(r: Run, dt: number) {
  const cam = r.camX, h = r.hero;
  for (const e of r.enemies) {
    if (!e.alive) continue;
    if (!e.awake) { if (e.x < cam + r.viewW + 24 && e.x > cam - 64) e.awake = true; else continue; }
    if (e.x < cam - 260 || e.x > cam + r.viewW + 260) continue; // far away: rest
    e.t += dt;
    if (e.kind === 'bee') {
      // a lazy figure-of-eight patrol around its spot
      const nx = e.x0 + Math.sin(e.t * 0.9) * 34;
      e.dir = nx < e.x ? -1 : 1;
      e.x = nx; e.y = e.y0 + Math.sin(e.t * 2.6) * 9;
      continue;
    }
    if (e.kind === 'lemon') e.vx = 24 * e.dir;
    if (e.kind === 'frog') {
      if (e.onGround) {
        e.vx = 0;
        e.timer -= dt;
        if (e.state === 0 && e.timer < 0.3) e.state = 1; // crouch
        if (e.timer <= 0) {
          e.dir = h.x + HW / 2 < e.x + 6 ? -1 : 1;
          if (Math.abs(h.x - e.x) > 200) e.dir = e.dir === 1 ? -1 : 1;
          e.vy = -250; e.vx = 46 * e.dir; e.state = 2; e.onGround = false; e.timer = 1.5;
        }
      }
    }
    e.vy = Math.min(TERMINAL, e.vy + G_DOWN * dt);
    // horizontal
    const nx = e.x + e.vx * dt;
    if (enemySolid(r, nx, e.y) || nx < 0 || nx + ENEMY_W > r.lv.cols * T) { e.dir = e.dir === 1 ? -1 : 1; e.vx = 0; }
    else e.x = nx;
    // vertical
    const prevB = e.y + ENEMY_H;
    e.y += e.vy * dt;
    e.onGround = false;
    const c0 = Math.floor(e.x / T), c1 = Math.floor((e.x + ENEMY_W - 0.01) / T), rb = Math.floor((e.y + ENEMY_H) / T);
    if (e.vy >= 0) for (let cx = c0; cx <= c1; cx++) {
      const k = tileAt(r.lv, r.tiles, cx, rb), top = rb * T;
      if (standable(k) && prevB <= top + 4 && e.y + ENEMY_H > top) { e.y = top - ENEMY_H; e.vy = 0; e.onGround = true; if (e.kind === 'frog' && e.state === 2) e.state = 0; }
    }
    if (e.vy < 0 && enemySolid(r, e.x, e.y)) { e.y = Math.ceil(e.y / T) * T; e.vy = 0; }
    // lemons turn around at ledges
    if (e.kind === 'lemon' && e.onGround) {
      const ahead = e.dir > 0 ? Math.floor((e.x + ENEMY_W + 1) / T) : Math.floor((e.x - 1) / T);
      if (!standable(tileAt(r.lv, r.tiles, ahead, rb))) e.dir = e.dir === 1 ? -1 : 1;
    }
    if (e.y > ROWS * T + 20) e.alive = false;
    const k = tileAt(r.lv, r.tiles, Math.floor((e.x + 6) / T), Math.floor((e.y + ENEMY_H - 2) / T));
    if (k === LIQUID_TOP || k === LIQUID) { e.alive = false; r.fx.push({ kind: 'splash', x: e.x, y: e.y, vx: 0, vy: 0, t: 0, life: 0.3 }); }
  }
}

function defeat(r: Run, e: Enemy) {
  e.alive = false;
  r.events.push('stomp');
  r.fx.push({ kind: 'puff', x: e.x - 2, y: e.y - 4, vx: 0, vy: 0, t: 0, life: 0.3 });
  for (let k = 0; k < 4; k++) r.fx.push({ kind: 'petal', x: e.x + 6, y: e.y + 4, vx: (k - 1.5) * 40, vy: -70 - k * 10, t: 0, life: 0.6, c: ['#F7B9CB', '#FFFFFF', '#FFE6A1', '#F7B9CB'][k] });
}

function hitEnemies(r: Run, prevBottom: number, inp: Input) {
  const h = r.hero;
  if (h.dead > 0) return;
  for (const e of r.enemies) {
    if (!e.alive || !overlap(h.x + 3, h.y + 6, HW - 6, HH - 6, e.x + 1, e.y + 1, ENEMY_W - 2, ENEMY_H - 2)) continue; // a graze doesn't count
    // A stomp: landing on it, OR meeting it while your feet are at its middle or higher (bees bob right at jump height,
    // so a jump that reaches one is rewarded, not punished). Only running into it from the side or below hurts.
    const feet = h.y + HH;
    if ((h.vy > 0 && prevBottom <= e.y + 7) || feet <= e.y + ENEMY_H * 0.6) {
      defeat(r, e);
      h.vy = -(inp.jump ? STOMP_HI : STOMP); h.jumping = inp.jump;
      h.extra = h.power === 'wand' ? 1 : 0;
      h.y = e.y - HH;
    } else hurt(r, e.x + 6);
  }
}

// ---------- the boss (the storm cloud, the frog king, the teapot, the sleepy moon: one fight, four looks) ----------
const BOSS_BOX = { x: 8, y: 10, w: 64, h: 40 };
export const BOSS_HOVER_Y = 18, BOSS_DIP_Y = 50; // dipping, its underside stays just above your head on the ground

function tickBoss(r: Run, dt: number, prevBottom = 0, inp?: Input) {
  const b = r.boss, lv = r.lv, h = r.hero;
  if (!b || lv.arena === null) return;
  // entering the arena closes it behind you
  if (!r.arenaLock && h.x > lv.arena + 24 && !h.dead) {
    r.arenaLock = true; b.state = 'enter'; b.st = 0; b.x = lv.cols * T - 120; b.y = -80;
    r.events.push('arena');
  }
  if (b.state === 'wait' || b.state === 'gone') return;
  b.t += dt; b.st += dt;
  if (b.inv > 0) b.inv -= dt;
  const hits = b.max - b.hp, left = lv.arena + 4, right = lv.cols * T - 84;
  const followX = (speed: number, aim: number) => { b.vx = approach(b.vx, Math.sign(aim - b.x) * speed, 120 * dt); if (Math.abs(aim - b.x) < 2) b.vx *= 0.9; b.x = Math.max(left, Math.min(right, b.x + b.vx * dt)); };
  const heroX = h.x + HW / 2 - 40;
  switch (b.state) {
    case 'enter':
      b.y = approach(b.y, BOSS_HOVER_Y, 70 * dt);
      if (b.y === BOSS_HOVER_Y) { b.state = 'hover'; b.st = 0; }
      break;
    case 'hover': {
      followX(38 + hits * 14, heroX + Math.sin(b.t * 0.8) * 70);
      b.y = BOSS_HOVER_Y + Math.sin(b.t * 2) * 3;
      b.dropT -= dt;
      if (b.dropT <= 0) {
        b.dropT = Math.max(0.28, 0.62 - hits * 0.1);
        r.shots.push({ kind: 'drop', x: b.x + 12 + rnd(r) * 56, y: b.y + 48, vy: 110 + hits * 15, alive: true });
      }
      b.boltT -= dt;
      if (b.boltT <= 0) {
        b.boltT = Math.max(1.5, 2.8 - hits * 0.4);
        r.shots.push({ kind: 'bolt', x: Math.max(b.x + 10, Math.min(b.x + 60, h.x + HW / 2 - 5)), y: b.y + 40, vy: 190 + hits * 20, alive: true });
      }
      if (b.st > Math.max(2.6, 4.2 - hits * 0.5)) { b.state = 'dip'; b.st = 0; }
      break;
    }
    case 'dip':
      followX(30 + hits * 8, heroX);
      b.y = approach(b.y, BOSS_DIP_Y, 75 * dt);
      if (b.st > 3.2) { b.state = 'rise'; b.st = 0; }
      break;
    case 'rise':
    case 'hurt':
      b.y = approach(b.y, BOSS_HOVER_Y, (b.state === 'hurt' ? 90 : 55) * dt);
      if (b.state === 'hurt' && b.st > 0.5) b.x = Math.max(left, Math.min(right, b.x + Math.sign(b.x - h.x) * 50 * dt));
      if (b.y === BOSS_HOVER_Y && b.st > 0.9) { b.state = 'hover'; b.st = 0; }
      break;
    case 'down':
      b.y += 25 * dt;
      if (rnd(r) < 0.2) r.fx.push({ kind: 'puff', x: b.x + rnd(r) * 64, y: b.y + rnd(r) * 40, vx: 0, vy: -20, t: 0, life: 0.3 });
      if (b.st > 1.6) {
        b.state = 'gone'; r.goalOn = true;
        for (let k = 0; k < 14; k++) r.fx.push({ kind: 'petal', x: b.x + 40, y: b.y + 30, vx: Math.cos(k) * 90, vy: -80 + Math.sin(k) * 60, t: 0, life: 1.2, c: ['#F7B9CB', '#FFFFFF', '#FFE6A1', '#DCCBF2'][k % 4] });
      }
      break;
  }
  // stomp it from above; touching it otherwise hurts
  if (!inp || h.dead > 0 || b.state === 'down' || b.state === 'enter') return;
  const bx = b.x + BOSS_BOX.x, by = b.y + BOSS_BOX.y;
  if (!overlap(h.x, h.y, HW, HH, bx, by, BOSS_BOX.w, BOSS_BOX.h)) return;
  if (h.vy > 0 && prevBottom <= by + 10) {
    h.vy = -(inp.jump ? 400 : 320); h.jumping = inp.jump; h.y = by - HH;
    h.extra = h.power === 'wand' ? 1 : 0;
    damageBoss(r, h.x + HW / 2, by);
  } else if (b.inv <= 0) hurt(r, bx + BOSS_BOX.w / 2);
}
function damageBoss(r: Run, x: number, y: number) {
  const b = r.boss;
  if (!b || b.inv > 0) return;
  b.hp--; b.inv = 1.2; r.shake = 0.3;
  r.events.push('bossHit');
  for (let k = 0; k < 5; k++) r.fx.push({ kind: 'sparkle', x, y, vx: (k - 2) * 40, vy: -40, t: 0, life: 0.4 });
  r.shots.forEach((s) => { s.alive = false; });
  if (b.hp <= 0) { b.state = 'down'; b.st = 0; r.events.push('bossDown'); }
  else { b.state = 'hurt'; b.st = 0; }
}
export const bossFrame = (b: Boss) => (b.state === 'hurt' || b.state === 'down' || b.inv > 0.6 ? 2 : Math.floor(b.t / 0.3) % 2);

function tickShots(r: Run, dt: number) {
  const h = r.hero;
  for (const s of r.shots) {
    if (!s.alive) continue;
    s.y += s.vy * dt;
    const w = s.kind === 'bolt' ? 10 : 6, hh = s.kind === 'bolt' ? 16 : 8;
    const k = tileAt(r.lv, r.tiles, Math.floor((s.x + w / 2) / T), Math.floor((s.y + hh) / T));
    if (SOLID.has(k) || k === ONEWAY || k === LIQUID_TOP || s.y > ROWS * T) {
      s.alive = false;
      r.fx.push({ kind: 'splash', x: s.x + w / 2 - 4, y: s.y + hh - 6, vx: 0, vy: 0, t: 0, life: 0.2 });
      continue;
    }
    if (h.dead <= 0 && overlap(h.x + 2, h.y + 6, HW - 4, HH - 6, s.x + 1, s.y + 2, w - 2, hh - 3)) { s.alive = false; hurt(r, s.x); }
  }
  if (r.shots.length > 40) r.shots = r.shots.filter((s) => s.alive);
}

function checkpoints(r: Run) {
  const h = r.hero;
  r.lv.checkpoints.forEach((c, i) => {
    if (r.checks[i] || h.x + HW < c.x + 4 || h.x > c.x + 12 || Math.abs(h.y + HH - c.y) > 40) return;
    r.checks[i] = true;
    r.check = { x: c.x, y: c.y };
    r.events.push('checkpoint');
    for (let k = 0; k < 6; k++) r.fx.push({ kind: 'sparkle', x: c.x + 4, y: c.y - 30, vx: Math.cos(k) * 40, vy: Math.sin(k) * 40, t: 0, life: 0.4 });
  });
}

function tickFx(r: Run, dt: number) {
  for (const f of r.fx) {
    f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.kind === 'petal' || f.kind === 'pop') f.vy += (f.kind === 'pop' ? 300 : 160) * dt;
  }
  if (r.fx.length > 0) r.fx = r.fx.filter((f) => f.t < f.life);
  for (const [i, t] of r.bumped) { if (t - dt <= 0) r.bumped.delete(i); else r.bumped.set(i, t - dt); }
  if (r.shake > 0) r.shake = Math.max(0, r.shake - dt);
}

// ---------- the camera: follows with a little look-ahead, clamped to the level (and the boss arena) ----------
export function clampCam(r: Run, x: number) {
  const max = Math.max(0, r.lv.cols * T - r.viewW);
  let min = 0;
  if (r.arenaLock) min = max;
  return Math.max(min, Math.min(max, x));
}

function camera(r: Run, dt: number) {
  const h = r.hero;
  const moving = Math.abs(h.vx) > 20;
  r.look = approach(r.look, moving ? h.face * 44 : h.face * 18, 90 * dt);
  const target = clampCam(r, h.x + HW / 2 - r.viewW / 2 + r.look);
  r.camX += (target - r.camX) * (1 - Math.exp(-dt * (r.arenaLock ? 3 : 7)));
  r.camX = clampCam(r, r.camX);
}

/** Stars for a finished level: finishing, all three lockets, and beating the par time. */
export const starsFor = (r: Run) => 1 + (r.lockets.length > 0 && r.lockets.every((l) => l.got) ? 1 : 0) + (r.time <= r.lv.def.par ? 1 : 0);

// ---------- Star Shot (decision 103): tap SHOOT to throw a star that bounces along the ground ----------
export const STAR_W = 7, STAR_H = 7;
const STAR_VX = 230, STAR_G = 800, STAR_BOUNCE = 210, STAR_LIFE = 1.5;
function shoot(r: Run) {
  const h = r.hero;
  h.cool = 0.28;
  const x = h.face > 0 ? h.x + HW - 2 : h.x - STAR_W + 2;
  r.stars.push({ x, y: h.y + 20, vx: STAR_VX * h.face, vy: h.onGround ? 0 : Math.min(0, h.vy * 0.2), t: 0, alive: true });
  r.events.push('shoot');
  r.fx.push({ kind: 'sparkle', x: x - 1, y: h.y + 17, vx: 0, vy: 0, t: 0, life: 0.15 });
}
function starSolid(r: Run, x: number, y: number) {
  return SOLID.has(tileAt(r.lv, r.tiles, Math.floor(x / T), Math.floor(y / T)));
}
function tickStars(r: Run, dt: number) {
  for (const s of r.stars) {
    if (!s.alive) continue;
    s.t += dt;
    s.vy = Math.min(TERMINAL, s.vy + STAR_G * dt);
    const nx = s.x + s.vx * dt;
    const front = s.vx > 0 ? nx + STAR_W : nx;
    if (starSolid(r, front, s.y + STAR_H / 2) || s.t > STAR_LIFE || nx < r.camX - 40 || nx > r.camX + r.viewW + 40) {
      s.alive = false;
      r.fx.push({ kind: 'puff', x: s.x - 4, y: s.y - 4, vx: 0, vy: 0, t: 0, life: 0.2 });
      continue;
    }
    s.x = nx;
    const ny = s.y + s.vy * dt;
    if (s.vy > 0) {
      const row = Math.floor((ny + STAR_H) / T);
      const k = tileAt(r.lv, r.tiles, Math.floor((s.x + STAR_W / 2) / T), row);
      if (standable(k) && s.y + STAR_H <= row * T + 4) { s.y = row * T - STAR_H; s.vy = -STAR_BOUNCE; }
      else if (k === LIQUID_TOP || k === LIQUID) { s.alive = false; r.fx.push({ kind: 'splash', x: s.x - 4, y: s.y, vx: 0, vy: 0, t: 0, life: 0.25 }); continue; }
      else s.y = ny;
    } else if (starSolid(r, s.x + STAR_W / 2, ny)) s.vy = 0; else s.y = ny;
    if (s.y > ROWS * T + 10) { s.alive = false; continue; }
    for (const e of r.enemies) {
      if (!e.alive || !overlap(s.x, s.y, STAR_W, STAR_H, e.x, e.y, ENEMY_W, ENEMY_H)) continue;
      s.alive = false; defeat(r, e); break;
    }
    const b = r.boss;
    if (s.alive && b && b.state !== 'wait' && b.state !== 'gone' && b.state !== 'down' && b.state !== 'enter'
      && overlap(s.x, s.y, STAR_W, STAR_H, b.x + BOSS_BOX.x, b.y + BOSS_BOX.y, BOSS_BOX.w, BOSS_BOX.h)) {
      s.alive = false;
      damageBoss(r, s.x, s.y);
    }
  }
  if (r.stars.length > 8) r.stars = r.stars.filter((s) => s.alive);
}

// ---------- the finish (decision 103): the tall pole, the slide, the castle, your prince or princess ----------
export const CASTLE_W = 80, CASTLE_H = 96;
export const castleDoor = (lv: Level) => lv.castle.x + CASTLE_W / 2;
const CONFETTI = ['#F7B9CB', '#FFFFFF', '#FFE6A1', '#C3E8D2', '#C7E3F7', '#DCCBF2'];
function burst(r: Run, x: number, y: number, n: number, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    r.fx.push({ kind: 'petal', x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 30, t: 0, life: 1.1, c: CONFETTI[i % CONFETTI.length] });
  }
  r.fx.push({ kind: 'sparkle', x: x - 4, y: y - 4, vx: 0, vy: 0, t: 0, life: 0.35 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; r.fx.push({ kind: 'sparkle', x: x - 4, y: y - 4, vx: Math.cos(a) * speed * 0.7, vy: Math.sin(a) * speed * 0.7, t: 0, life: 0.6 }); }
}
function grabPole(r: Run) {
  const h = r.hero, ground = r.lv.goal.y, low = ground - HH;
  const y = Math.max(POLE_TOP, Math.min(low, h.y));
  const grab = Math.max(0, Math.min(1, (low - y) / (low - POLE_TOP)));
  r.cleared = DT; r.events.push('clear');
  h.y = y; h.vx = 0; h.vy = 0; h.face = 1; h.floating = false; h.onGround = false; h.inv = 0;
  r.stars.forEach((s) => { s.alive = false; });
  r.win = { stage: 'slide', t: 0, flagY: POLE_TOP + 4, grab, bursts: 1 + Math.round(grab * 4), burstT: 0.2, mate: { x: castleDoor(r.lv) - HW / 2, vx: 0, run: 0 } };
  burst(r, r.lv.goal.x + 8, y + 10, 10, 60);
}
/** True while your hero is out of sight inside the castle. */
export const heroInside = (r: Run) => r.win?.stage === 'inside';
/** True once your prince or princess has come out to meet you. */
export const mateOut = (r: Run) => !!r.win && (r.win.stage === 'out' || r.win.stage === 'meet' || r.win.stage === 'done');

function tickWin(r: Run, dt: number) {
  const w = r.win, h = r.hero, lv = r.lv;
  if (!w) return;
  w.t += dt;
  const ground = lv.goal.y, door = castleDoor(lv), poleX = lv.goal.x + 8;
  // fireworks over the castle: more of them the higher you grabbed the pole
  if (w.bursts > 0 && (w.burstT -= dt) <= 0) {
    w.bursts--; w.burstT = 0.38;
    burst(r, lv.castle.x + 10 + rnd(r) * (CASTLE_W - 20), lv.castle.y - CASTLE_H - 4 - rnd(r) * 26, 14);
  }
  const walk = (o: { x: number; vx: number; run: number }, to: number, speed: number) => {
    const d = to - o.x;
    if (Math.abs(d) <= speed * dt) { o.x = to; o.vx = 0; return true; }
    o.vx = Math.sign(d) * speed; o.x += o.vx * dt; o.run += speed * dt;
    return false;
  };
  switch (w.stage) {
    case 'slide': {
      h.x = poleX - 2 - HW; h.vx = 0; h.vy = 1; h.onGround = false;
      h.y = Math.min(ground - HH, h.y + 150 * dt);
      w.flagY = Math.min(ground - 16, w.flagY + 150 * dt);
      if (h.y >= ground - HH && w.flagY >= ground - 16) { w.stage = 'hop'; w.t = 0; h.onGround = true; h.vy = 0; }
      break;
    }
    case 'hop':
      if (w.t > 0.25) { h.x = poleX + 3; w.stage = 'walk'; w.t = 0; }
      break;
    case 'walk': {
      h.onGround = true; h.face = 1;
      const o = { x: h.x, vx: h.vx, run: h.run };
      const there = walk(o, door - HW / 2, 78);
      h.x = o.x; h.vx = o.vx; h.run = o.run;
      if (there) { w.stage = 'inside'; w.t = 0; r.events.push('door'); }
      break;
    }
    case 'inside':
      if (w.t > 0.7) { w.stage = 'out'; w.t = 0; h.x = door - HW / 2; w.mate.x = door - HW / 2; }
      break;
    case 'out': {
      // out you come together: you a step to the left, your prince or princess just beside you
      const o = { x: h.x, vx: h.vx, run: h.run };
      const a = walk(o, door - HW / 2 - 30, 55);
      h.x = o.x; h.vx = o.vx; h.run = o.run; h.face = -1;
      const b = w.t < 0.25 ? false : walk(w.mate, door - HW / 2 - 2, 55);
      if (a && b) {
        w.stage = 'meet'; w.t = 0; h.face = 1; r.events.push('meet');
        r.fx.push({ kind: 'love', x: door - HW / 2 - 23, y: ground - HH - 30, vx: 0, vy: -12, t: 0, life: 1.7 });
        burst(r, door - HW / 2 - 9, ground - HH - 14, 12, 70);
      }
      break;
    }
    case 'meet':
      if (w.t > 1.6) { w.stage = 'done'; r.events.push('home'); }
      break;
  }
}
