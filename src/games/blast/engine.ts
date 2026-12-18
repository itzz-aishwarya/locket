// Color Blast's rules (decision 107): a run-and-gun with Contra's feel (troopers that duck and fire level with you,
// lifts, a health bar; ideas from the hanessn1/Contra demo) and one new idea: the Gloom has drained the colour from
// six places, and every paint shot that lands (on a Gloom critter, the ground, a wall) splashes it back. Painting fills
// your Rainbow meter; when it's full, RAINBOW wipes the screen. Each place ends with its Gloom giant. 120 Hz, headless.
//
// Maps (12 rows; the ground's top is row 9):
//   # ground   - ledge (stand on it, jump up through it)   B block   ~ goo (deadly)   ^ thorns   a c e props
//   P start   g gloomling   o trooper   i ink-bat   s spitter   j bouncer   h shield-bearer   L lift (rides up and down)
//   r a rush of gloomlings from the right   1 / 2 / 3 paint pods (spread / rapid / beam)   K the boss arena
import type { Place } from './scenery';

export const T = 16, ROWS = 12, DT = 1 / 120;
export const E = 0, GROUND = 1, LEDGE = 2, BLOCK = 3, GOO = 4, THORN = 5;
export type Weapon = 'basic' | 'spread' | 'rapid' | 'beam';
export const WEAPON_NAME: Record<Weapon, string> = { basic: 'Paint', spread: 'Spread', rapid: 'Rapid', beam: 'Beam' };
const POD: Record<string, Weapon> = { '1': 'spread', '2': 'rapid', '3': 'beam' };

export type StageDef = { id: string; n: number; place: Place; name: string; boss: string; bossHp: number; moves: BossMove[]; map: string[] };
export type BossMove = 'fan' | 'rain' | 'summon' | 'slam';
export type FoeKind = 'gloomling' | 'trooper' | 'inkbat' | 'spitter' | 'bouncer' | 'shield';
export type Stage = {
  def: StageDef; cols: number; tiles: Uint8Array; start: { x: number; y: number }; arena: number | null;
  props: { kind: 'a' | 'c' | 'e'; col: number; row: number }[]; foes: { kind: FoeKind; x: number; y: number }[];
  lifts: { x: number; y: number }[]; waves: number[]; pods: { x: number; y: number; weapon: Weapon }[];
};
const FOE_CH: Record<string, FoeKind> = { g: 'gloomling', o: 'trooper', i: 'inkbat', s: 'spitter', j: 'bouncer', h: 'shield' };

export function parseStage(def: StageDef): Stage {
  const cols = Math.max(...def.map.map((r) => r.length)), tiles = new Uint8Array(cols * ROWS);
  const st: Stage = { def, cols, tiles, start: { x: 2 * T, y: 9 * T }, arena: null, props: [], foes: [], lifts: [], waves: [], pods: [] };
  def.map.forEach((row, r) => [...row].forEach((ch, c) => {
    const i = r * cols + c, x = c * T, y = r * T;
    if (ch === '#') tiles[i] = GROUND; else if (ch === '-') tiles[i] = LEDGE; else if (ch === 'B') tiles[i] = BLOCK;
    else if (ch === '~') tiles[i] = GOO; else if (ch === '^') tiles[i] = THORN;
    else if (ch === 'a' || ch === 'c' || ch === 'e') st.props.push({ kind: ch, col: c, row: r });
    else if (ch === 'P') st.start = { x: x + 2, y: y + T };
    else if (ch === 'K') st.arena = x;
    else if (ch === 'L') st.lifts.push({ x, y });
    else if (ch === 'r') st.waves.push(x);
    else if (POD[ch]) st.pods.push({ x, y, weapon: POD[ch] });
    else if (FOE_CH[ch]) st.foes.push({ kind: FOE_CH[ch], x, y });
  }));
  return st;
}

// ---------- tuning ----------
export const PW = 12, PH = 34, PH_LOW = 20;
const RUN = 112, ACC = 900, DEC = 1200, AIR = 700, JUMP = 420, G_UP = 980, G_DOWN = 1250, G_CUT = 2600, TERMINAL = 420, COYOTE = 0.1, BUFFER = 0.14;
export const HEARTS = 5, LIVES = 3, HURT_INV = 1.3;
const SHOT = { basic: { rate: 0.2, speed: 280, max: 4, dmg: 1 }, rapid: { rate: 0.09, speed: 320, max: 7, dmg: 1 }, spread: { rate: 0.28, speed: 260, max: 15, dmg: 1 }, beam: { rate: 0.38, speed: 420, max: 2, dmg: 3 } } as const;
export const FOE_SIZE: Record<FoeKind, [number, number]> = { gloomling: [14, 20], trooper: [14, 26], inkbat: [16, 12], spitter: [14, 20], bouncer: [16, 16], shield: [16, 24] };
const FOE_HP: Record<FoeKind, number> = { gloomling: 1, trooper: 3, inkbat: 1, spitter: 3, bouncer: 2, shield: 3 };
const FOE_SCORE: Record<FoeKind, number> = { gloomling: 100, trooper: 200, inkbat: 120, spitter: 200, bouncer: 150, shield: 250 };
export const LIFT_W = 48, LIFT_H = 7, LIFT_RISE = 72;
export const BOSS_W = 72, BOSS_H = 56;

export type Input = { left: boolean; right: boolean; up: boolean; down: boolean; jump: boolean; jumpPressed: boolean; fire: boolean; rainbow?: boolean };
export const NO_INPUT: Input = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, fire: false, rainbow: false };
export type Player = { x: number; y: number; vx: number; vy: number; face: 1 | -1; aim: [number, number]; onGround: boolean; lift: number; crouch: boolean; coyote: number; buffer: number; cool: number; weapon: Weapon; inv: number; dead: number; run: number; drop: number; hearts: number; hurt: number };
export type Shot = { x: number; y: number; vx: number; vy: number; dmg: number; beam: boolean; alive: boolean; t: number; c: string };
const SHOT_DROOP = 150; // px/s²: paint blobs arc down and splash the ground ahead (the beam flies straight)
export type Pellet = { x: number; y: number; vx: number; vy: number; g: number; alive: boolean };
export type Foe = { kind: FoeKind; x: number; y: number; vx: number; vy: number; hp: number; dir: 1 | -1; t: number; onGround: boolean; awake: boolean; alive: boolean; cool: number; y0: number; duck: number; flash: number; paint: number };
export type Lift = { x: number; y: number; y0: number; t: number };
export type Pod = { x: number; y: number; y0: number; t: number; hp: number; weapon: Weapon; alive: boolean };
export type Pickup = { x: number; y: number; vy: number; weapon: Weapon; got: boolean; rest: boolean };
export type Boss = { x: number; y: number; hp: number; max: number; state: 'wait' | 'enter' | 'fight' | 'slam' | 'down' | 'gone'; t: number; st: number; inv: number; cool: number; vx: number; next: number; flash: number };
export type Splat = { x: number; y: number; r: number; c: string };
export type Fx = { kind: 'boom' | 'drop' | 'ring'; x: number; y: number; vx: number; vy: number; t: number; life: number; c: string };
export type Ev = 'shoot' | 'hit' | 'pop' | 'hurt' | 'die' | 'over' | 'power' | 'jump' | 'bossHit' | 'bossDown' | 'clear' | 'arena' | 'rainbow' | 'ready' | 'block';
export type Run = {
  st: Stage; tiles: Uint8Array; p: Player; shots: Shot[]; pellets: Pellet[]; foes: Foe[]; lifts: Lift[]; pods: Pod[]; pickups: Pickup[]; boss: Boss | null; fx: Fx[];
  splats: Splat[]; painted: Uint8Array; propPainted: Uint8Array; paintable: number; paintedCount: number; meter: number; rainbowT: number;
  waves: boolean[]; lives: number; score: number; kills: number; time: number; clock: number; camX: number; viewW: number; arenaLock: boolean; cleared: number; over: number; events: Ev[]; seed: number; safeX: number; shotN: number;
};

export function newRun(st: Stage): Run {
  const painted = new Uint8Array(st.cols * ROWS);
  // only surfaces you can see and reach count: a tile with open air beside it (the buried soil doesn't)
  const t = (c: number, r: number) => (c < 0 || c >= st.cols || r < 0 || r >= ROWS ? GROUND : st.tiles[r * st.cols + c]);
  let paintable = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < st.cols; c++) {
    const k = st.tiles[r * st.cols + c];
    if (k === E || k === GOO) { painted[r * st.cols + c] = 2; continue; }
    if ([t(c, r - 1), t(c - 1, r), t(c + 1, r), t(c, r + 1)].some((n) => n === E)) paintable++; else painted[r * st.cols + c] = 2;
  }
  paintable += st.props.length * 2;
  return {
    st, tiles: st.tiles, p: newPlayer(st.start.x, st.start.y, HEARTS), shots: [], pellets: [],
    foes: st.foes.map((f) => newFoe(f.kind, f.x + 1, f.y + T - FOE_SIZE[f.kind][1])),
    lifts: st.lifts.map((l) => ({ x: l.x, y: l.y, y0: l.y, t: (l.x % 50) / 10 })),
    pods: st.pods.map((q) => ({ x: q.x, y: q.y, y0: q.y, t: q.x / 50, hp: 2, weapon: q.weapon, alive: true })), pickups: [],
    boss: st.arena !== null ? { x: 0, y: -90, hp: st.def.bossHp, max: st.def.bossHp, state: 'wait', t: 0, st: 0, inv: 0, cool: 1.6, vx: 40, next: 0, flash: 0 } : null,
    fx: [], splats: [], painted, propPainted: new Uint8Array(st.props.length), paintable, paintedCount: 0, meter: 0, rainbowT: 0,
    waves: st.waves.map(() => false), lives: LIVES, score: 0, kills: 0, time: 0, clock: 0, camX: 0, viewW: 422, arenaLock: false, cleared: 0, over: 0, events: [], seed: 4242, safeX: st.start.x, shotN: 0,
  };
}
const newPlayer = (x: number, feetY: number, hearts: number): Player => ({ x, y: feetY - PH, vx: 0, vy: 0, face: 1, aim: [1, 0], onGround: false, lift: -1, crouch: false, coyote: 0, buffer: 0, cool: 0, weapon: 'basic', inv: 2, dead: 0, run: 0, drop: 0, hearts, hurt: 0 });
const newFoe = (kind: FoeKind, x: number, y: number): Foe => ({ kind, x, y, vx: 0, vy: 0, hp: FOE_HP[kind], dir: -1, t: (x % 97) / 10, onGround: false, awake: false, alive: true, cool: 1 + (x % 60) / 40, y0: y, duck: 0, flash: 0, paint: 0 });
const rnd = (r: Run) => ((r.seed = (r.seed * 16807) % 2147483647) - 1) / 2147483646;
const overlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
export const tileAt = (r: Run, c: number, row: number) => (c < 0 || c >= r.st.cols ? GROUND : row < 0 || row >= ROWS ? E : r.tiles[row * r.st.cols + c]);
const solidK = (k: number) => k === GROUND || k === BLOCK;
const standK = (k: number) => solidK(k) || k === LEDGE;
export const solidAt = (r: Run, x: number, y: number) => solidK(tileAt(r, Math.floor(x / T), Math.floor(y / T)));
export const pH = (p: Player) => (p.crouch ? PH_LOW : PH);
export const paintPct = (r: Run) => Math.min(100, Math.round((r.paintedCount / Math.max(1, r.paintable)) * 100));
export const fh = (f: Foe) => (f.kind === 'trooper' && f.duck > 0 ? 16 : FOE_SIZE[f.kind][1]);

// ---------- paint ----------
/** A splash of paint: the renderer washes the Gloom off there; the meter and the painted share go up. */
function splat(r: Run, x: number, y: number, rad: number, c?: string) {
  const col = c ?? PAINT_OF(r, r.shotN++);
  r.splats.push({ x, y, r: rad, c: col });
  const c0 = Math.max(0, Math.floor((x - rad) / T)), c1 = Math.min(r.st.cols - 1, Math.floor((x + rad) / T));
  const r0 = Math.max(0, Math.floor((y - rad) / T)), r1 = Math.min(ROWS - 1, Math.floor((y + rad) / T));
  let fresh = 0;
  for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
    const i = rr * r.st.cols + cc;
    if (r.painted[i]) continue; // painted already, or not a surface
    if (Math.hypot(cc * T + 8 - x, rr * T + 8 - y) > rad + 8) continue;
    r.painted[i] = 1; fresh++;
  }
  r.st.props.forEach((pr, i) => { if (!r.propPainted[i] && Math.abs(pr.col * T + 8 - x) < rad + 16 && Math.abs(pr.row * T - y) < rad + 24) { r.propPainted[i] = 1; fresh += 2; } });
  r.paintedCount += fresh;
  addMeter(r, 1 + fresh * 0.6);
}
let paintOf: (r: Run, n: number) => string = () => '#FF6FA8';
const PAINT_OF = (r: Run, n: number) => paintOf(r, n);
/** The renderer tells the engine the place's paint colours (kept out of the rules so they stay art-free). */
export function setPaints(colours: Record<string, string[]>) { paintOf = (r, n) => { const list = colours[r.st.def.place]; return list[n % list.length]; }; }
function addMeter(r: Run, n: number) { const was = r.meter; r.meter = Math.min(100, r.meter + n); if (was < 100 && r.meter >= 100) r.events.push('ready'); }

// ---------- you ----------
function movePlayer(r: Run, inp: Input, dt: number): 'ok' | 'fell' {
  const p = r.p;
  const want = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  const wasCrouch = p.crouch;
  p.crouch = p.onGround && inp.down && !want;
  if (wasCrouch && !p.crouch) { if (boxHits(r, p.x, p.y - (PH - PH_LOW), PW, PH)) p.crouch = true; else p.y -= PH - PH_LOW; }
  else if (!wasCrouch && p.crouch) p.y += PH - PH_LOW;
  if (want) p.face = want > 0 ? 1 : -1;
  const ay = (inp.up ? -1 : 0) + (inp.down && !p.onGround ? 1 : 0) + (inp.down && p.onGround && want ? 1 : 0);
  p.aim = ay === 0 ? [p.face, 0] : want === 0 ? (p.onGround && ay > 0 ? [p.face, 0] : [0, ay]) : [want, ay];
  const target = p.crouch ? 0 : want * RUN;
  if (p.hurt > 0) p.hurt -= dt; // a moment of knock-back after a hit
  else {
    const acc = p.onGround ? (want ? (Math.sign(p.vx) === -want ? DEC : ACC) : DEC) : AIR;
    p.vx = p.vx < target ? Math.min(target, p.vx + acc * dt) : Math.max(target, p.vx - acc * dt);
  }
  if (inp.jumpPressed) p.buffer = BUFFER; else p.buffer = Math.max(0, p.buffer - dt);
  p.coyote = p.onGround ? COYOTE : Math.max(0, p.coyote - dt);
  if (p.buffer > 0 && p.coyote > 0) {
    p.buffer = 0; p.coyote = 0;
    const under = tileAt(r, Math.floor((p.x + PW / 2) / T), Math.floor((p.y + pH(p) + 1) / T));
    if (inp.down && (under === LEDGE || p.lift >= 0)) { p.drop = 0.25; p.y += 3; p.lift = -1; }
    else { if (p.crouch) { p.crouch = false; p.y -= PH - PH_LOW; } p.vy = -JUMP; p.onGround = false; p.lift = -1; r.events.push('jump'); }
  }
  if (p.drop > 0) p.drop -= dt;
  // riding a lift: it carries you
  if (p.lift >= 0) { const l = r.lifts[p.lift]; if (l && Math.abs(p.x + PW / 2 - (l.x + LIFT_W / 2)) < LIFT_W / 2 + PW / 2 && p.vy >= 0) p.y = l.y - pH(p); else p.lift = -1; }
  const g = p.vy < 0 ? (inp.jump ? G_UP : G_CUT) : G_DOWN;
  p.vy = Math.min(TERMINAL, p.vy + g * dt);
  const h = pH(p);
  let nx = p.x + p.vx * dt;
  nx = Math.max(r.camX + 2, Math.min(r.st.cols * T - PW - 2, nx));
  if (r.arenaLock) nx = Math.max(nx, r.st.arena! + 2);
  if (!boxHits(r, nx, p.y, PW, h)) p.x = nx;
  else { const dir = Math.sign(nx - p.x); while (!boxHits(r, p.x + dir, p.y, PW, h) && Math.abs(nx - p.x) >= 1) p.x += dir; p.vx = 0; }
  const ny = p.y + p.vy * dt;
  p.onGround = false;
  if (p.vy >= 0) {
    // the same columns as the wall check (an inset here let you land a hair inside a step's side, and stick there)
    const c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + PW - 0.01) / T), row = Math.floor((ny + h) / T);
    let land = -1;
    for (let c = c0; c <= c1; c++) { const k = tileAt(r, c, row), top = row * T; if (solidK(k) || (k === LEDGE && p.drop <= 0 && p.y + h <= top + 1)) { land = top; break; } }
    // lifts
    let liftHit = -1;
    if (p.drop <= 0) r.lifts.forEach((l, i) => { if (p.x + PW > l.x + 2 && p.x < l.x + LIFT_W - 2 && p.y + h <= l.y + 2 && ny + h >= l.y && (land < 0 || l.y < land)) { land = l.y; liftHit = i; } });
    if (land >= 0 && ny + h >= land) { p.y = land - h; p.vy = 0; p.onGround = true; p.lift = liftHit; }
    else p.y = ny;
  } else if (boxHits(r, p.x, ny, PW, h)) { p.y = Math.ceil(ny / T) * T; p.vy = 0; }
  else p.y = ny;
  p.run += Math.abs(p.vx) * dt;
  if (p.onGround && !p.crouch && p.lift < 0) r.safeX = p.x;
  if (p.y > ROWS * T + 30) return 'fell';
  const c0 = Math.floor((p.x + 2) / T), c1 = Math.floor((p.x + PW - 2) / T), r0 = Math.floor((p.y + 4) / T), r1 = Math.floor((p.y + h - 1) / T);
  for (let rr = r0; rr <= r1; rr++) for (let c = c0; c <= c1; c++) { const k = tileAt(r, c, rr); if (k === GOO || (k === THORN && p.y + h > rr * T + 6)) return 'fell'; }
  return 'ok';
}
function boxHits(r: Run, x: number, y: number, w: number, h: number) {
  const c0 = Math.floor(x / T), c1 = Math.floor((x + w - 0.01) / T), r0 = Math.floor(y / T), r1 = Math.floor((y + h - 0.01) / T);
  for (let rr = r0; rr <= r1; rr++) for (let c = c0; c <= c1; c++) if (solidK(tileAt(r, c, rr))) return true;
  return false;
}
export function muzzle(p: Player): [number, number] {
  const [ax, ay] = p.aim, h = pH(p);
  return [p.x + PW / 2 + ax * 12 + (ax === 0 ? p.face * 2 : 0), p.y + h * 0.5 + ay * 13];
}
function fire(r: Run) {
  const p = r.p, w = SHOT[p.weapon];
  if (p.cool > 0 || r.shots.filter((s) => s.alive).length >= w.max) return;
  p.cool = w.rate;
  const [mx, my] = muzzle(p), [ax, ay] = p.aim, base = Math.atan2(ay, ax);
  for (const da of p.weapon === 'spread' ? [-0.42, -0.21, 0, 0.21, 0.42] : [0]) r.shots.push({ x: mx, y: my, vx: Math.cos(base + da) * w.speed, vy: Math.sin(base + da) * w.speed, dmg: w.dmg, beam: p.weapon === 'beam', alive: true, t: 0, c: PAINT_OF(r, r.shotN++) });
  r.events.push('shoot');
}

// ---------- one step ----------
export function step(r: Run, inp: Input, dt = DT) {
  r.clock += dt;
  r.splats.length = 0;
  if (r.rainbowT > 0) r.rainbowT -= dt;
  if (r.over > 0) { r.over += dt; tickFx(r, dt); return; }
  if (r.cleared > 0) { r.cleared += dt; tickFx(r, dt); tickShots(r, dt); return; }
  const p = r.p;
  for (const l of r.lifts) { l.t += dt; l.y = l.y0 - (Math.sin(l.t * 0.9) * 0.5 + 0.5) * LIFT_RISE; }
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) { if (r.lives < 0) { r.over = dt; r.events.push('over'); } else respawn(r, HEARTS); }
    tickWorld(r, dt); tickFx(r, dt); return;
  }
  r.time += dt;
  if (p.inv > 0) p.inv -= dt;
  if (p.cool > 0) p.cool -= dt;
  if (movePlayer(r, inp, dt) === 'fell') {
    // a fall or the goo costs two hearts and puts you back on safe ground
    p.hearts -= 2; r.events.push('hurt');
    if (p.hearts <= 0) { loseLife(r); tickFx(r, dt); return; }
    const hearts = p.hearts; respawn(r, hearts, true); return;
  }
  if (inp.fire) fire(r);
  if (inp.rainbow && r.meter >= 100) rainbow(r);
  const target = Math.max(0, Math.min(r.st.cols * T - r.viewW, p.x + PW / 2 - r.viewW * 0.38));
  if (!r.arenaLock && target > r.camX) r.camX += (target - r.camX) * Math.min(1, dt * 8);
  if (r.arenaLock) r.camX += (Math.min(r.st.cols * T - r.viewW, r.st.arena!) - r.camX) * Math.min(1, dt * 3);
  r.st.waves.forEach((x, i) => {
    if (r.waves[i] || r.camX + r.viewW < x) return;
    r.waves[i] = true;
    for (let k = 0; k < 3; k++) { const f = newFoe('gloomling', r.camX + r.viewW + 10 + k * 28, 0); f.awake = true; f.y = groundBelow(r, f.x + 7, 0) - FOE_SIZE.gloomling[1]; r.foes.push(f); }
  });
  tickWorld(r, dt);
  hits(r);
  tickFx(r, dt);
}
function groundBelow(r: Run, x: number, y: number) {
  for (let row = Math.max(0, Math.floor(y / T)); row < ROWS; row++) if (standK(tileAt(r, Math.floor(x / T), row))) return row * T;
  return ROWS * T;
}
function tickWorld(r: Run, dt: number) {
  tickShots(r, dt); tickFoes(r, dt); tickPods(r, dt); tickBoss(r, dt);
  for (const q of r.pellets) {
    if (!q.alive) continue;
    q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.x < r.camX - 30 || q.x > r.camX + r.viewW + 30 || q.y > ROWS * T + 10 || solidAt(r, q.x + 3, q.y + 3)) {
      if (q.alive && q.y < ROWS * T) r.fx.push({ kind: 'drop', x: q.x, y: q.y, vx: 0, vy: 0, t: 0, life: 0.25, c: '#3B2550' });
      q.alive = false;
    }
  }
  if (r.pellets.length > 60) r.pellets = r.pellets.filter((q) => q.alive);
}
function tickShots(r: Run, dt: number) {
  for (const s of r.shots) {
    if (!s.alive) continue;
    s.t += dt; if (!s.beam) s.vy += SHOT_DROOP * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < r.camX - 16 || s.x > r.camX + r.viewW + 16 || s.y < -16 || s.y > ROWS * T + 8) { s.alive = false; continue; }
    if (solidAt(r, s.x, s.y) || tileAt(r, Math.floor(s.x / T), Math.floor(s.y / T)) === LEDGE && s.vy > 0) {
      splat(r, s.x - Math.sign(s.vx) * 3, s.y - Math.sign(s.vy) * 3, s.beam ? 16 : 13, s.c);
      if (!s.beam) s.alive = false;
    }
  }
  if (r.shots.length > 40) r.shots = r.shots.filter((s) => s.alive);
}
const aimAt = (fx: number, fy: number, p: Player, speed: number): [number, number] => { const dx = p.x + PW / 2 - fx, dy = p.y + pH(p) / 2 - fy, d = Math.hypot(dx, dy) || 1; return [(dx / d) * speed, (dy / d) * speed]; };
const onScreen = (r: Run, x: number, w = 16) => x + w > r.camX - 8 && x < r.camX + r.viewW + 8;

function tickFoes(r: Run, dt: number) {
  const p = r.p;
  for (const f of r.foes) {
    if (!f.alive) continue;
    if (!f.awake) { if (f.x < r.camX + r.viewW + 12) { f.awake = true; f.dir = p.x < f.x ? -1 : 1; } else continue; }
    if (f.x < r.camX - 50) { f.alive = false; continue; }
    f.t += dt; if (f.flash > 0) f.flash -= dt; if (f.duck > 0) f.duck -= dt;
    const [w, h0] = FOE_SIZE[f.kind];
    if (f.kind === 'inkbat') {
      f.x += (p.x < f.x ? -34 : 34) * dt; f.y = f.y0 + Math.sin(f.t * 2.4) * 18;
      if ((f.cool -= dt) <= 0 && Math.abs(p.x - f.x) < 70 && f.y < p.y && onScreen(r, f.x)) { f.cool = 2.4; r.pellets.push({ x: f.x + 6, y: f.y + 12, vx: 0, vy: 40, g: 300, alive: true }); }
      continue;
    }
    f.dir = p.x + PW / 2 < f.x + w / 2 ? -1 : 1;
    if (f.kind === 'trooper') {
      // stands its ground: fires level with you, ducks now and then (as in Contra)
      f.vx = 0;
      const level = Math.abs(p.y + pH(p) * 0.5 - (f.y + 10)) < 20;
      if ((f.cool -= dt) <= 0 && onScreen(r, f.x) && p.dead <= 0) {
        if (level) { f.cool = 1.7; r.pellets.push({ x: f.x + (f.dir > 0 ? w : -6), y: f.y + 8, vx: 115 * f.dir, vy: 0, g: 0, alive: true }); }
        else { f.cool = 0.4; if (rnd(r) < 0.3) f.duck = 0.9; }
      }
    } else if (f.kind === 'spitter') {
      f.vx = 0;
      if ((f.cool -= dt) <= 0 && onScreen(r, f.x) && p.dead <= 0) {
        f.cool = 2.3;
        const dx = p.x + PW / 2 - (f.x + 7), t = 0.95, vx = dx / t, vy = -(0.5 * 420 * t) + (p.y - f.y) / t;
        r.pellets.push({ x: f.x + 4, y: f.y, vx: Math.max(-140, Math.min(140, vx)), vy: Math.max(-260, vy), g: 420, alive: true });
      }
    } else if (f.kind === 'gloomling') f.vx = 46 * f.dir;
    else if (f.kind === 'shield') f.vx = 26 * f.dir;
    else if (f.kind === 'bouncer' && f.onGround) { f.vx = 0; if ((f.cool -= dt) <= 0) { f.vy = -300; f.vx = 68 * f.dir; f.onGround = false; f.cool = 1.1; } }
    f.vy = Math.min(TERMINAL, f.vy + G_DOWN * dt);
    const nx = f.x + f.vx * dt;
    if (boxHits(r, nx, f.y, w, h0)) { if (f.kind === 'gloomling' && f.onGround) f.vy = -250; f.vx = 0; }
    else if (f.kind !== 'bouncer' && f.onGround && !standK(tileAt(r, Math.floor((nx + (f.vx > 0 ? w : 0)) / T), Math.floor((f.y + h0 + 2) / T))) && f.kind !== 'gloomling') f.vx = 0; // troopers and shield-bearers don't walk off ledges
    else f.x = nx;
    const prevB = f.y + h0;
    f.y += f.vy * dt; f.onGround = false;
    const row = Math.floor((f.y + h0) / T);
    for (const c of [Math.floor((f.x + 1) / T), Math.floor((f.x + w - 1) / T)]) { const k = tileAt(r, c, row), top = row * T; if (f.vy >= 0 && standK(k) && prevB <= top + 4) { f.y = top - h0; f.vy = 0; f.onGround = true; break; } }
    if (f.vy < 0 && boxHits(r, f.x, f.y, w, h0)) { f.y = Math.ceil(f.y / T) * T; f.vy = 0; }
    if (f.y > ROWS * T + 20) f.alive = false;
  }
}
function tickPods(r: Run, dt: number) {
  for (const q of r.pods) { if (!q.alive) continue; q.t += dt; q.y = q.y0 + Math.sin(q.t * 2) * 6; }
  for (const k of r.pickups) {
    if (k.got) continue;
    if (!k.rest) { k.vy = Math.min(TERMINAL, k.vy + 700 * dt); const ny = k.y + k.vy * dt, row = Math.floor((ny + 12) / T); if (k.vy > 0 && standK(tileAt(r, Math.floor((k.x + 6) / T), row)) && k.y + 12 <= row * T + 4) { k.y = row * T - 12; k.rest = true; } else k.y = ny; if (k.y > ROWS * T) k.got = true; }
    const p = r.p;
    if (p.dead <= 0 && overlap(p.x, p.y, PW, pH(p), k.x, k.y, 12, 12)) { k.got = true; p.weapon = k.weapon; r.events.push('power'); splat(r, k.x + 6, k.y + 6, 16); }
  }
}

// ---------- the Gloom giant ----------
function tickBoss(r: Run, dt: number) {
  const b = r.boss, st = r.st, p = r.p;
  if (!b || st.arena === null) return;
  if (!r.arenaLock && p.x > st.arena + 40 && p.dead <= 0) { r.arenaLock = true; b.state = 'enter'; b.st = 0; b.x = st.cols * T - 130; b.y = -80; r.events.push('arena'); }
  if (b.state === 'wait' || b.state === 'gone') return;
  b.t += dt; b.st += dt; if (b.inv > 0) b.inv -= dt; if (b.flash > 0) b.flash -= dt;
  const frac = 1 - b.hp / b.max, left = st.arena + 24, right = st.cols * T - BOSS_W - 16;
  if (b.state === 'enter') { b.y += (22 - b.y) * Math.min(1, dt * 2); if (b.st > 1.6) { b.state = 'fight'; b.st = 0; } return; }
  if (b.state === 'down') {
    b.y += 30 * dt;
    if (rnd(r) < 0.35) { r.fx.push({ kind: 'boom', x: b.x + rnd(r) * BOSS_W, y: b.y + rnd(r) * BOSS_H, vx: 0, vy: 0, t: 0, life: 0.4, c: '#FFFFFF' }); splat(r, b.x + rnd(r) * BOSS_W, b.y + BOSS_H, 22); }
    if (b.st > 2.2) { b.state = 'gone'; r.cleared = dt; r.events.push('clear'); r.score += 5000 + paintPct(r) * 40; }
    return;
  }
  if (b.state === 'slam') {
    // drops to the ground, then rises: get out from under it
    const floor = 9 * T - BOSS_H;
    if (b.st < 0.5) b.y += (-6 - b.y) * Math.min(1, dt * 4);
    else if (b.st < 1.0) b.y = Math.min(floor, b.y + 420 * dt);
    else if (b.st < 1.1) { if (b.next === 0) { b.next = 1; r.events.push('block'); for (let k = -2; k <= 2; k++) if (k) r.pellets.push({ x: b.x + BOSS_W / 2, y: floor + BOSS_H - 8, vx: k * 50, vy: -160, g: 420, alive: true }); } }
    else { b.y += (22 - b.y) * Math.min(1, dt * 2.5); if (b.st > 2.2) { b.state = 'fight'; b.st = 0; b.next = 0; } }
    return;
  }
  const speed = 40 + frac * 45;
  b.x += Math.sign(b.vx) * speed * dt;
  if (b.x < left) { b.x = left; b.vx = speed; } else if (b.x > right) { b.x = right; b.vx = -speed; }
  b.y = 22 + Math.sin(b.t * 1.3) * 10;
  if ((b.cool -= dt) <= 0) {
    b.cool = Math.max(1.4, 2.4 - frac * 0.8);
    const moves = st.def.moves, mv = moves[Math.floor(rnd(r) * moves.length)];
    const fx = b.x + BOSS_W / 2, fy = b.y + BOSS_H - 6;
    if (mv === 'fan') { const [vx, vy] = aimAt(fx, fy, p, 90), a = Math.atan2(vy, vx); for (const da of frac > 0.6 ? [-0.32, 0, 0.32] : [-0.2, 0.2]) r.pellets.push({ x: fx, y: fy, vx: Math.cos(a + da) * 90, vy: Math.sin(a + da) * 90, g: 0, alive: true }); }
    else if (mv === 'rain') { for (let k = 0; k < 4; k++) r.pellets.push({ x: st.arena + 40 + rnd(r) * (r.viewW - 80), y: -10 - k * 30, vx: 0, vy: 30, g: 260, alive: true }); }
    else if (mv === 'summon') { if (r.foes.filter((f) => f.alive && f.awake).length < 4) for (const d of [-1, 1]) { const f = newFoe('gloomling', fx + d * 30, b.y + BOSS_H - 20); f.awake = true; f.vy = -120; r.foes.push(f); } }
    else if (mv === 'slam') { b.state = 'slam'; b.st = 0; b.next = 0; }
  }
}

// ---------- hits ----------
function hits(r: Run) {
  const p = r.p, h = pH(p);
  for (const s of r.shots) {
    if (!s.alive) continue;
    for (const f of r.foes) {
      if (!f.alive || !f.awake) continue;
      const [w] = FOE_SIZE[f.kind], fhh = fh(f), fy = f.y + FOE_SIZE[f.kind][1] - fhh;
      if (!overlap(s.x - 4, s.y - 4, 8, 8, f.x, fy, w, fhh)) continue;
      // a shield-bearer's shield stops shots from its front (come at it from above or behind)
      if (f.kind === 'shield' && Math.sign(s.vx) === -f.dir && Math.abs(s.vy) < Math.abs(s.vx) * 0.8) { if (!s.beam) s.alive = false; splat(r, s.x, s.y, 7, s.c); f.paint = Math.min(1, f.paint + 0.25); r.events.push('block'); break; }
      if (!s.beam) s.alive = false;
      f.hp -= s.dmg; f.flash = 0.12; f.paint = Math.min(1, f.paint + 0.5);
      splat(r, s.x, s.y, 12, s.c);
      if (f.hp <= 0) { f.alive = false; r.kills++; r.score += FOE_SCORE[f.kind]; r.events.push('pop'); r.fx.push({ kind: 'boom', x: f.x + w / 2, y: fy + fhh / 2, vx: 0, vy: 0, t: 0, life: 0.35, c: s.c }); splat(r, f.x + w / 2, f.y + 10, 34, s.c); addMeter(r, 5); }
      else r.events.push('hit');
      if (!s.alive) break;
    }
    if (!s.alive) continue;
    for (const q of r.pods) {
      if (!q.alive || !overlap(s.x - 4, s.y - 4, 8, 8, q.x, q.y, 18, 14)) continue;
      s.alive = false; q.hp--;
      if (q.hp <= 0) { q.alive = false; r.pickups.push({ x: q.x + 3, y: q.y, vy: -160, weapon: q.weapon, got: false, rest: false }); r.events.push('pop'); splat(r, q.x + 9, q.y + 7, 18, s.c); }
      break;
    }
    const b = r.boss;
    if (s.alive && b && (b.state === 'fight' || b.state === 'slam') && overlap(s.x - 4, s.y - 4, 8, 8, b.x + 6, b.y + 6, BOSS_W - 12, BOSS_H - 10)) {
      if (!s.beam) s.alive = false;
      if (b.inv <= 0) {
        b.hp -= s.dmg; b.inv = s.beam ? 0.25 : 0.05; b.flash = 0.1; r.events.push('bossHit'); r.score += 20; addMeter(r, 1);
        if (b.hp <= 0) { b.hp = 0; b.state = 'down'; b.st = 0; r.events.push('bossDown'); r.pellets.forEach((q) => { q.alive = false; }); }
      }
    }
  }
  if (p.dead > 0 || p.inv > 0) return;
  for (const f of r.foes) {
    if (!f.alive || !f.awake) continue;
    const [w] = FOE_SIZE[f.kind], fhh = fh(f), fy = f.y + FOE_SIZE[f.kind][1] - fhh;
    if (overlap(p.x + 3, p.y + 6, PW - 6, h - 8, f.x + 2, fy + 2, w - 4, fhh - 4)) { hurt(r, f.x + w / 2); return; }
  }
  for (const q of r.pellets) if (q.alive && overlap(p.x + 3, p.y + 6, PW - 6, h - 8, q.x + 1, q.y + 1, 4, 4)) { q.alive = false; hurt(r, q.x); return; }
  const b = r.boss;
  if (b && (b.state === 'fight' || b.state === 'slam') && overlap(p.x + 2, p.y + 4, PW - 4, h - 4, b.x + 8, b.y + 10, BOSS_W - 16, BOSS_H - 14)) hurt(r, b.x + BOSS_W / 2);
}
function hurt(r: Run, fromX: number) {
  const p = r.p;
  if (p.inv > 0 || p.dead > 0 || r.cleared) return;
  p.hearts--; r.events.push('hurt');
  if (p.hearts <= 0) { loseLife(r); return; }
  p.inv = HURT_INV; p.hurt = 0.18; p.vx = (p.x + PW / 2 < fromX ? -1 : 1) * 110; p.vy = -170; p.onGround = false; p.lift = -1;
}
function loseLife(r: Run) {
  const p = r.p;
  r.lives--; p.dead = 1.1; p.vx = p.vy = 0; p.hearts = 0; r.events.push('die');
  r.fx.push({ kind: 'boom', x: p.x + PW / 2, y: p.y + 16, vx: 0, vy: 0, t: 0, life: 0.45, c: '#FFFFFF' });
}
function respawn(r: Run, hearts: number, keepWeapon = false) {
  const st = r.st, weapon = r.p.weapon;
  // after a fall, a step back from the edge you fell at, so there's room to run up and jump
  let x = Math.max(r.camX + 28, r.arenaLock ? st.arena! + 24 : 0, keepWeapon ? Math.min(r.safeX - 40, r.camX + r.viewW * 0.5) : 0);
  const safe = (cx: number) => { const feet = groundBelow(r, cx + PW / 2, 0), k = tileAt(r, Math.floor((cx + PW / 2) / T), Math.floor(feet / T) - 1); return feet < ROWS * T && k !== THORN && k !== GOO ? feet : -1; };
  let feet = safe(x);
  for (let k = 0; k < 60 && feet < 0; k++) { x += 8; feet = safe(x); }
  if (feet < 0) feet = 9 * T;
  r.p = newPlayer(x, feet, hearts);
  if (keepWeapon) r.p.weapon = weapon;
  r.pellets.forEach((q) => { q.alive = false; });
  for (const f of r.foes) if (f.alive && Math.abs(f.x - x) < 56) f.alive = false;
}
/** RAINBOW: a wave of colour across the screen: every Gloom critter in sight is painted away, the giant takes a big hit. */
function rainbow(r: Run) {
  r.meter = 0; r.rainbowT = 1; r.events.push('rainbow');
  r.pellets.forEach((q) => { q.alive = false; });
  for (const f of r.foes) if (f.alive && f.awake && onScreen(r, f.x)) { f.alive = false; r.kills++; r.score += FOE_SCORE[f.kind]; splat(r, f.x + 8, f.y + 10, 26); }
  for (let x = r.camX + 12; x < r.camX + r.viewW; x += 30) for (let y = 40; y < ROWS * T; y += 34) splat(r, x + rnd(r) * 10, y + rnd(r) * 10, 22);
  r.meter = 0; // the splashes above don't refill it
  const b = r.boss;
  if (b && (b.state === 'fight' || b.state === 'slam')) { b.hp = Math.max(0, b.hp - 6); b.flash = 0.3; if (b.hp <= 0) { b.state = 'down'; b.st = 0; r.events.push('bossDown'); } }
}
function tickFx(r: Run, dt: number) {
  for (const f of r.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; }
  if (r.fx.length) r.fx = r.fx.filter((f) => f.t < f.life);
}
