// Blast Run's rules (decision 106): a run-and-gun in the spirit of Contra, in Locket's worlds. You run right (the
// screen never scrolls back), jump, crouch and aim in eight directions, firing while FIRE is held. Each world's
// critters charge, swoop and hop at you, turrets in the walls track you and shoot, runners pour in from the right, and
// floating weapon pods give spread, rapid or laser shots (lost when you're hit). One hit costs a life. Each stage ends
// at its world's boss. Pure logic at 120 Hz; the maps use Star Dash's tiles (dash/engine parseLevel), plus:
//   Y  a turret set in a block     r  a wave of runners from the right     1 / 2 / 3  a weapon pod: spread / rapid / laser
import type { World } from '../dash/assets';
import { BLOCK, FLOAT, GIFT, GIFT_EMPTY, GROUND, HAZARD, LIQUID, LIQUID_TOP, type Level, type LevelDef, ONEWAY, parseLevel, ROWS, T, tileAt } from '../dash/engine';

export { T, ROWS };
export const DT = 1 / 120;
export type Weapon = 'basic' | 'spread' | 'rapid' | 'laser';
export const WEAPON_NAME: Record<Weapon, string> = { basic: 'Blaster', spread: 'Spread', rapid: 'Rapid', laser: 'Laser' };
export const WEAPON_LETTER: Record<Weapon, string> = { basic: 'B', spread: 'S', rapid: 'R', laser: 'L' };
const POD_WEAPON: Record<string, Weapon> = { '1': 'spread', '2': 'rapid', '3': 'laser' };

export type StageDef = { id: string; n: number; world: World; name: string; boss: string; bossHp: number; map: string[] };
export type Stage = { def: StageDef; lv: Level; turrets: { x: number; y: number }[]; waves: number[]; pods: { x: number; y: number; weapon: Weapon }[] };

export function parseStage(def: StageDef): Stage {
  const turrets: Stage['turrets'] = [], waves: number[] = [], pods: Stage['pods'] = [];
  const map = def.map.map((row, r) => [...row].map((ch, c) => {
    if (ch === 'Y') { turrets.push({ x: c * T, y: r * T }); return 'B'; }
    if (ch === 'r') { waves.push(c * T); return '.'; }
    if (POD_WEAPON[ch]) { pods.push({ x: c * T, y: r * T, weapon: POD_WEAPON[ch] }); return '.'; }
    return ch;
  }).join(''));
  const lv = parseLevel({ id: def.id, world: def.world, name: def.name, par: 0, map } as LevelDef);
  return { def, lv, turrets, waves, pods };
}

// ---------- tuning ----------
export const PW = 12, PH = 34, PH_LOW = 20; // your box standing / crouching
const RUN = 112, ACC = 900, DEC = 1200, AIR = 700, JUMP = 410, G_UP = 980, G_DOWN = 1500, G_CUT = 2600, TERMINAL = 420, COYOTE = 0.1, BUFFER = 0.14;
export const LIVES = 4, INV = 2.5; // five tries in all (cozy: decision 106)
const SHOT = { basic: { rate: 0.2, speed: 280, max: 4, dmg: 1 }, rapid: { rate: 0.09, speed: 320, max: 7, dmg: 1 }, spread: { rate: 0.28, speed: 260, max: 15, dmg: 1 }, laser: { rate: 0.4, speed: 420, max: 2, dmg: 3 } } as const;
const E_SHOT = 95; // enemy pellet speed: slow enough to see and dodge

export type Input = { left: boolean; right: boolean; up: boolean; down: boolean; jump: boolean; jumpPressed: boolean; fire: boolean };
export const NO_INPUT: Input = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, fire: false };
export type Player = { x: number; y: number; vx: number; vy: number; face: 1 | -1; aim: [number, number]; onGround: boolean; crouch: boolean; coyote: number; buffer: number; cool: number; weapon: Weapon; inv: number; dead: number; run: number; drop: number };
export type Shot = { x: number; y: number; vx: number; vy: number; dmg: number; laser: boolean; alive: boolean; t: number };
export type Pellet = { x: number; y: number; vx: number; vy: number; alive: boolean };
export type Foe = { kind: 'walker' | 'flier' | 'hopper'; x: number; y: number; vx: number; vy: number; hp: number; dir: 1 | -1; t: number; onGround: boolean; awake: boolean; alive: boolean; cool: number; y0: number };
export type Turret = { x: number; y: number; hp: number; cool: number; aim: [number, number]; alive: boolean };
export type Pod = { x: number; y: number; y0: number; t: number; hp: number; weapon: Weapon; alive: boolean };
export type Pickup = { x: number; y: number; vy: number; weapon: Weapon; got: boolean; rest: boolean };
export type Boss = { x: number; y: number; hp: number; max: number; state: 'wait' | 'enter' | 'fight' | 'down' | 'gone'; t: number; st: number; inv: number; cool: number; bombT: number; vx: number };
export type Fx = { kind: 'boom' | 'spark' | 'puff'; x: number; y: number; vx: number; vy: number; t: number; life: number; c?: string };
export type Ev = 'shoot' | 'hit' | 'pop' | 'hurt' | 'die' | 'over' | 'power' | 'jump' | 'bossHit' | 'bossDown' | 'clear' | 'arena' | 'turret';
export type Run = {
  st: Stage; tiles: Uint8Array; p: Player; shots: Shot[]; pellets: Pellet[]; foes: Foe[]; turrets: Turret[]; pods: Pod[]; pickups: Pickup[]; boss: Boss | null; fx: Fx[];
  waves: boolean[]; lives: number; score: number; kills: number; time: number; clock: number; camX: number; viewW: number; arenaLock: boolean; cleared: number; over: number; events: Ev[]; seed: number; safeX: number;
};

const ENEMY_KIND: Record<string, Foe['kind']> = { bee: 'flier', lemon: 'walker', frog: 'hopper' };
export const FOE_W = 12, FOE_H = 12, BOSS_BOX = { x: 8, y: 10, w: 64, h: 40 };

export function newRun(st: Stage): Run {
  const lv = st.lv;
  const r: Run = {
    st, tiles: lv.tiles.slice(), p: newPlayer(lv.start.x, lv.start.y), shots: [], pellets: [],
    foes: lv.enemies.map((e) => newFoe(ENEMY_KIND[e.kind], e.x + 2, e.y + 4)),
    turrets: st.turrets.map((t) => ({ x: t.x, y: t.y, hp: 5, cool: 1.2, aim: [-1, 0], alive: true })),
    pods: st.pods.map((p) => ({ x: p.x, y: p.y, y0: p.y, t: p.x / 50, hp: 2, weapon: p.weapon, alive: true })), pickups: [],
    boss: lv.arena !== null ? { x: 0, y: -90, hp: st.def.bossHp, max: st.def.bossHp, state: 'wait', t: 0, st: 0, inv: 0, cool: 1.5, bombT: 2.5, vx: 0 } : null,
    fx: [], waves: st.waves.map(() => false), lives: LIVES, score: 0, kills: 0, time: 0, clock: 0, camX: 0, viewW: 422, arenaLock: false, cleared: 0, over: 0, events: [], seed: 4242, safeX: lv.start.x,
  };
  return r;
}
const newPlayer = (x: number, feetY: number): Player => ({ x, y: feetY - PH, vx: 0, vy: 0, face: 1, aim: [1, 0], onGround: false, crouch: false, coyote: 0, buffer: 0, cool: 0, weapon: 'basic', inv: INV, dead: 0, run: 0, drop: 0 });
const newFoe = (kind: Foe['kind'], x: number, y: number): Foe => ({ kind, x, y, vx: 0, vy: 0, hp: kind === 'hopper' ? 2 : 1, dir: -1, t: (x % 97) / 10, onGround: false, awake: false, alive: true, cool: 1 + (x % 60) / 40, y0: y });
const rnd = (r: Run) => ((r.seed = (r.seed * 16807) % 2147483647) - 1) / 2147483646;
const overlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
const SOLID = new Set([GROUND, FLOAT, BLOCK, GIFT, GIFT_EMPTY]);
const at = (r: Run, c: number, row: number) => tileAt(r.st.lv, r.tiles, c, row);
export const solidAt = (r: Run, x: number, y: number) => SOLID.has(at(r, Math.floor(x / T), Math.floor(y / T)));
const standable = (k: number) => SOLID.has(k) || k === ONEWAY;
export const pH = (p: Player) => (p.crouch ? PH_LOW : PH);

// ---------- you ----------
function movePlayer(r: Run, inp: Input, dt: number) {
  const p = r.p;
  const want = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  // crouch: down on the ground, standing still (down + a direction aims low and keeps running, as in the original)
  const wasCrouch = p.crouch;
  p.crouch = p.onGround && inp.down && !want;
  if (wasCrouch && !p.crouch) { if (boxHits(r, p.x, p.y - (PH - PH_LOW), PW, PH)) p.crouch = true; else p.y -= PH - PH_LOW; }
  else if (!wasCrouch && p.crouch) p.y += PH - PH_LOW;
  if (want) p.face = want > 0 ? 1 : -1;
  // aim: eight ways
  const ax = want, ay = (inp.up ? -1 : 0) + (inp.down && !p.onGround ? 1 : 0) + (inp.down && p.onGround && want ? 1 : 0);
  p.aim = ay === 0 ? [p.face, 0] : ax === 0 ? (p.onGround && ay > 0 ? [p.face, 0] : [0, ay]) : [ax, ay];
  // run
  const target = p.crouch ? 0 : want * RUN;
  const acc = p.onGround ? (want ? (Math.sign(p.vx) === -want ? DEC : ACC) : DEC) : AIR;
  p.vx = p.vx < target ? Math.min(target, p.vx + acc * dt) : Math.max(target, p.vx - acc * dt);
  // jump (down + jump drops through a one-way ledge)
  if (inp.jumpPressed) p.buffer = BUFFER; else p.buffer = Math.max(0, p.buffer - dt);
  p.coyote = p.onGround ? COYOTE : Math.max(0, p.coyote - dt);
  if (p.buffer > 0 && p.coyote > 0) {
    p.buffer = 0; p.coyote = 0;
    const under = at(r, Math.floor((p.x + PW / 2) / T), Math.floor((p.y + pH(p) + 1) / T));
    if (inp.down && under === ONEWAY) { p.drop = 0.25; p.y += 2; }
    else { if (p.crouch) { p.crouch = false; p.y -= PH - PH_LOW; } p.vy = -JUMP; p.onGround = false; r.events.push('jump'); }
  }
  if (p.drop > 0) p.drop -= dt;
  const g = p.vy < 0 ? (inp.jump ? G_UP : G_CUT) : G_DOWN;
  p.vy = Math.min(TERMINAL, p.vy + g * dt);
  // move x
  const h = pH(p);
  let nx = p.x + p.vx * dt;
  nx = Math.max(r.camX + 2, Math.min(r.st.lv.cols * T - PW - 2, nx)); // the screen's left edge is a wall
  if (r.arenaLock) nx = Math.max(nx, r.st.lv.arena! + 2);
  if (!boxHits(r, nx, p.y, PW, h)) p.x = nx;
  else { const dir = Math.sign(nx - p.x); while (!boxHits(r, p.x + dir, p.y, PW, h) && Math.abs(nx - p.x) >= 1) p.x += dir; p.vx = 0; }
  // move y
  const ny = p.y + p.vy * dt;
  p.onGround = false;
  if (p.vy >= 0) {
    const c0 = Math.floor((p.x + 1) / T), c1 = Math.floor((p.x + PW - 1) / T), row = Math.floor((ny + h) / T);
    let land = -1;
    for (let c = c0; c <= c1; c++) {
      const k = at(r, c, row), top = row * T;
      if (SOLID.has(k) || (k === ONEWAY && p.drop <= 0 && p.y + h <= top + 1)) { land = top; break; }
    }
    if (land >= 0 && ny + h >= land) { p.y = land - h; p.vy = 0; p.onGround = true; }
    else p.y = ny;
  } else if (boxHits(r, p.x, ny, PW, h)) { p.y = Math.ceil(ny / T) * T; p.vy = 0; }
  else p.y = ny;
  p.run += Math.abs(p.vx) * dt;
  if (p.onGround && !p.crouch) r.safeX = p.x;
  // hazards: thorns, liquid, falling out
  if (p.y > ROWS * T + 30) return true;
  const c0 = Math.floor((p.x + 2) / T), c1 = Math.floor((p.x + PW - 2) / T), r0 = Math.floor((p.y + 4) / T), r1 = Math.floor((p.y + h - 1) / T);
  for (let rr = r0; rr <= r1; rr++) for (let c = c0; c <= c1; c++) { const k = at(r, c, rr); if (k === HAZARD || k === LIQUID || (k === LIQUID_TOP && p.y + h > rr * T + 6)) return true; }
  return false;
}
function boxHits(r: Run, x: number, y: number, w: number, h: number) {
  const c0 = Math.floor(x / T), c1 = Math.floor((x + w - 0.01) / T), r0 = Math.floor(y / T), r1 = Math.floor((y + h - 0.01) / T);
  for (let rr = r0; rr <= r1; rr++) for (let c = c0; c <= c1; c++) if (SOLID.has(at(r, c, rr))) return true;
  return false;
}

/** Where your shots leave from: the blaster's muzzle for the way you aim. */
export function muzzle(p: Player): [number, number] {
  const [ax, ay] = p.aim, h = pH(p);
  const cx = p.x + PW / 2, cy = p.y + (p.crouch ? h * 0.45 : h * 0.42);
  return [cx + ax * 12 + (ax === 0 ? p.face * 2 : 0), cy + ay * 13];
}
function fire(r: Run) {
  const p = r.p, w = SHOT[p.weapon];
  if (p.cool > 0 || r.shots.filter((s) => s.alive).length >= w.max) return;
  p.cool = w.rate;
  const [mx, my] = muzzle(p), [ax, ay] = p.aim, n = Math.hypot(ax, ay) || 1;
  const base = Math.atan2(ay / n, ax / n);
  const angles = p.weapon === 'spread' ? [-0.42, -0.21, 0, 0.21, 0.42] : [0];
  for (const da of angles) r.shots.push({ x: mx, y: my, vx: Math.cos(base + da) * w.speed, vy: Math.sin(base + da) * w.speed, dmg: w.dmg, laser: p.weapon === 'laser', alive: true, t: 0 });
  r.fx.push({ kind: 'spark', x: mx - 3, y: my - 3, vx: 0, vy: 0, t: 0, life: 0.06 });
  r.events.push('shoot');
}

// ---------- one fixed step ----------
export function step(r: Run, inp: Input, dt = DT) {
  r.clock += dt;
  if (r.over > 0) { r.over += dt; tickFx(r, dt); return; }
  if (r.cleared > 0) { r.cleared += dt; tickFx(r, dt); tickShots(r, dt); return; }
  const p = r.p;
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) { if (r.lives < 0) { r.over = dt; r.events.push('over'); } else respawn(r); }
    tickWorld(r, dt); tickFx(r, dt); return;
  }
  r.time += dt;
  if (p.inv > 0) p.inv -= dt;
  if (p.cool > 0) p.cool -= dt;
  if (movePlayer(r, inp, dt)) { die(r); tickFx(r, dt); return; }
  if (inp.fire) fire(r);
  // camera: forward only, a little ahead of you
  const target = Math.max(0, Math.min(r.st.lv.cols * T - r.viewW, p.x + PW / 2 - r.viewW * 0.38));
  if (!r.arenaLock && target > r.camX) r.camX += (target - r.camX) * Math.min(1, dt * 8);
  if (r.arenaLock) r.camX += (Math.min(r.st.lv.cols * T - r.viewW, r.st.lv.arena!) - r.camX) * Math.min(1, dt * 3);
  // runner waves
  r.st.waves.forEach((x, i) => {
    if (r.waves[i] || r.camX + r.viewW < x) return;
    r.waves[i] = true;
    for (let k = 0; k < 3; k++) { const f = newFoe('walker', r.camX + r.viewW + 10 + k * 26, 0); f.awake = true; f.dir = -1; f.y = groundBelow(r, f.x + 6, 0) - FOE_H; r.foes.push(f); }
  });
  tickWorld(r, dt);
  hits(r);
  tickFx(r, dt);
}
function groundBelow(r: Run, x: number, y: number) {
  for (let row = Math.max(0, Math.floor(y / T)); row < ROWS; row++) if (standable(at(r, Math.floor(x / T), row))) return row * T;
  return ROWS * T;
}

function tickWorld(r: Run, dt: number) {
  tickShots(r, dt);
  tickFoes(r, dt);
  tickTurrets(r, dt);
  tickPods(r, dt);
  tickBoss(r, dt);
  for (const q of r.pellets) {
    if (!q.alive) continue;
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.x < r.camX - 20 || q.x > r.camX + r.viewW + 20 || q.y < -20 || q.y > ROWS * T + 10 || solidAt(r, q.x + 2, q.y + 2)) q.alive = false;
  }
  if (r.pellets.length > 60) r.pellets = r.pellets.filter((q) => q.alive);
}

function tickShots(r: Run, dt: number) {
  for (const s of r.shots) {
    if (!s.alive) continue;
    s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < r.camX - 16 || s.x > r.camX + r.viewW + 16 || s.y < -16 || s.y > ROWS * T + 8 || (!s.laser && solidAt(r, s.x, s.y))) s.alive = false;
  }
  if (r.shots.length > 40) r.shots = r.shots.filter((s) => s.alive);
}

function aimAt(fromX: number, fromY: number, p: Player, speed: number): [number, number] {
  const dx = p.x + PW / 2 - fromX, dy = p.y + pH(p) / 2 - fromY, d = Math.hypot(dx, dy) || 1;
  return [(dx / d) * speed, (dy / d) * speed];
}
const onScreen = (r: Run, x: number, w = 16) => x + w > r.camX - 8 && x < r.camX + r.viewW + 8;

function tickFoes(r: Run, dt: number) {
  const p = r.p;
  for (const f of r.foes) {
    if (!f.alive) continue;
    if (!f.awake) { if (f.x < r.camX + r.viewW + 12) { f.awake = true; f.dir = p.x < f.x ? -1 : 1; } else continue; }
    if (f.x < r.camX - 40) { f.alive = false; continue; }
    f.t += dt;
    if (f.kind === 'flier') {
      // swoops toward you in a wave, and drops a pellet now and then
      f.x += (p.x < f.x ? -38 : 38) * dt;
      f.y = f.y0 + Math.sin(f.t * 2.4) * 22;
      if ((f.cool -= dt) <= 0 && onScreen(r, f.x)) { f.cool = 2.4; const [vx, vy] = aimAt(f.x + 6, f.y + 10, p, E_SHOT); r.pellets.push({ x: f.x + 4, y: f.y + 10, vx, vy, alive: true }); }
      continue;
    }
    if (f.kind === 'walker') f.vx = 48 * f.dir;
    if (f.kind === 'hopper' && f.onGround) {
      f.vx = 0;
      if ((f.cool -= dt) <= 0) { f.dir = p.x < f.x ? -1 : 1; f.vy = -300; f.vx = 70 * f.dir; f.onGround = false; f.cool = 1.1; }
    }
    f.vy = Math.min(TERMINAL, f.vy + G_DOWN * dt);
    const nx = f.x + f.vx * dt;
    if (boxHits(r, nx, f.y, FOE_W, FOE_H)) { if (f.kind === 'walker') { f.vy = -260; } f.vx = 0; } else f.x = nx; // runners hop over a step
    const prevB = f.y + FOE_H;
    f.y += f.vy * dt; f.onGround = false;
    const row = Math.floor((f.y + FOE_H) / T);
    for (const c of [Math.floor((f.x + 1) / T), Math.floor((f.x + FOE_W - 1) / T)]) {
      const k = at(r, c, row), top = row * T;
      if (f.vy >= 0 && standable(k) && prevB <= top + 4) { f.y = top - FOE_H; f.vy = 0; f.onGround = true; break; }
    }
    if (f.vy < 0 && boxHits(r, f.x, f.y, FOE_W, FOE_H)) { f.y = Math.ceil(f.y / T) * T; f.vy = 0; }
    if (f.y > ROWS * T + 20) f.alive = false;
  }
}

function tickTurrets(r: Run, dt: number) {
  const p = r.p;
  for (const t of r.turrets) {
    if (!t.alive || !onScreen(r, t.x)) continue;
    const dx = p.x + PW / 2 - (t.x + 8), dy = p.y + pH(p) / 2 - (t.y + 8), a = Math.atan2(dy, dx);
    const oct = Math.round(a / (Math.PI / 4));
    t.aim = [Math.round(Math.cos(oct * Math.PI / 4)), Math.round(Math.sin(oct * Math.PI / 4))];
    if ((t.cool -= dt) <= 0 && p.dead <= 0 && Math.abs(dx) < 220) {
      t.cool = 2.3;
      const n = Math.hypot(t.aim[0], t.aim[1]) || 1;
      r.pellets.push({ x: t.x + 6 + t.aim[0] * 9, y: t.y + 6 + t.aim[1] * 9, vx: (t.aim[0] / n) * E_SHOT, vy: (t.aim[1] / n) * E_SHOT, alive: true });
      r.events.push('turret');
    }
  }
}

function tickPods(r: Run, dt: number) {
  for (const q of r.pods) { if (!q.alive) continue; q.t += dt; q.y = q.y0 + Math.sin(q.t * 2) * 6; }
  for (const k of r.pickups) {
    if (k.got) continue;
    if (!k.rest) {
      k.vy = Math.min(TERMINAL, k.vy + 700 * dt);
      const ny = k.y + k.vy * dt, row = Math.floor((ny + 12) / T);
      if (k.vy > 0 && standable(at(r, Math.floor((k.x + 6) / T), row)) && k.y + 12 <= row * T + 4) { k.y = row * T - 12; k.rest = true; }
      else k.y = ny;
      if (k.y > ROWS * T) k.got = true;
    }
    const p = r.p;
    if (p.dead <= 0 && overlap(p.x, p.y, PW, pH(p), k.x, k.y, 12, 12)) { k.got = true; p.weapon = k.weapon; r.events.push('power'); burst(r, k.x + 6, k.y + 6, 8, '#FFD86A'); }
  }
}

// ---------- the boss: hovers in its arena, fires fans of pellets and drops bombs ----------
function tickBoss(r: Run, dt: number) {
  const b = r.boss, lv = r.st.lv, p = r.p;
  if (!b || lv.arena === null) return;
  if (!r.arenaLock && p.x > lv.arena + 40 && p.dead <= 0) { r.arenaLock = true; b.state = 'enter'; b.st = 0; b.x = lv.cols * T - 120; b.y = -80; r.events.push('arena'); }
  if (b.state === 'wait' || b.state === 'gone') return;
  b.t += dt; b.st += dt;
  if (b.inv > 0) b.inv -= dt;
  const frac = 1 - b.hp / b.max, left = lv.arena + 30, right = lv.cols * T - 90;
  if (b.state === 'enter') { b.y += (20 - b.y) * Math.min(1, dt * 2); if (b.st > 1.6) { b.state = 'fight'; b.st = 0; } return; }
  if (b.state === 'down') {
    b.y += 30 * dt;
    if (rnd(r) < 0.3) r.fx.push({ kind: 'boom', x: b.x + rnd(r) * 70, y: b.y + rnd(r) * 50, vx: 0, vy: 0, t: 0, life: 0.4 });
    if (b.st > 2) { b.state = 'gone'; r.cleared = dt; r.events.push('clear'); r.score += 5000; }
    return;
  }
  // drift across, faster as it weakens
  const speed = 40 + frac * 50;
  b.vx = b.vx || speed;
  b.x += Math.sign(b.vx) * speed * dt;
  if (b.x < left) { b.x = left; b.vx = speed; } else if (b.x > right) { b.x = right; b.vx = -speed; }
  b.y = 20 + Math.sin(b.t * 1.3) * 10;
  if ((b.cool -= dt) <= 0) {
    b.cool = Math.max(1.3, 2.3 - frac * 0.8);
    const fromX = b.x + 40, fromY = b.y + 44, [vx, vy] = aimAt(fromX, fromY, p, E_SHOT), a = Math.atan2(vy, vx);
    for (const da of frac > 0.6 ? [-0.3, 0, 0.3] : [-0.18, 0.18]) r.pellets.push({ x: fromX, y: fromY, vx: Math.cos(a + da) * E_SHOT * 0.9, vy: Math.sin(a + da) * E_SHOT * 0.9, alive: true });
  }
  if ((b.bombT -= dt) <= 0) { b.bombT = 4 - frac; r.pellets.push({ x: b.x + 20 + rnd(r) * 40, y: b.y + 48, vx: 0, vy: 90, alive: true }); }
}

// ---------- hits ----------
function hits(r: Run) {
  const p = r.p, h = pH(p);
  for (const s of r.shots) {
    if (!s.alive) continue;
    for (const f of r.foes) {
      if (!f.alive || !f.awake || !overlap(s.x - 3, s.y - 3, 6, 6, f.x, f.y, FOE_W, FOE_H)) continue;
      if (!s.laser) s.alive = false;
      f.hp -= s.dmg;
      if (f.hp <= 0) { f.alive = false; r.kills++; r.score += 100; r.events.push('pop'); r.fx.push({ kind: 'boom', x: f.x - 4, y: f.y - 4, vx: 0, vy: 0, t: 0, life: 0.35 }); burst(r, f.x + 6, f.y + 6, 5); }
      else r.events.push('hit');
      if (!s.alive) break;
    }
    if (!s.alive) continue;
    for (const t of r.turrets) {
      if (!t.alive || !overlap(s.x - 3, s.y - 3, 6, 6, t.x, t.y, T, T)) continue;
      s.alive = false; t.hp -= s.dmg; r.events.push('hit');
      if (t.hp <= 0) { t.alive = false; r.kills++; r.score += 300; r.events.push('pop'); r.fx.push({ kind: 'boom', x: t.x - 4, y: t.y - 4, vx: 0, vy: 0, t: 0, life: 0.45 }); burst(r, t.x + 8, t.y + 8, 8); }
      break;
    }
    if (!s.alive) continue;
    for (const q of r.pods) {
      if (!q.alive || !overlap(s.x - 3, s.y - 3, 6, 6, q.x, q.y, 16, 12)) continue;
      s.alive = false; q.hp--;
      if (q.hp <= 0) { q.alive = false; r.pickups.push({ x: q.x + 2, y: q.y, vy: -160, weapon: q.weapon, got: false, rest: false }); r.events.push('pop'); burst(r, q.x + 8, q.y + 6, 8, '#FFD86A'); }
      break;
    }
    const b = r.boss;
    if (s.alive && b && b.state === 'fight' && overlap(s.x - 3, s.y - 3, 6, 6, b.x + BOSS_BOX.x, b.y + BOSS_BOX.y, BOSS_BOX.w, BOSS_BOX.h)) {
      if (!s.laser) s.alive = false;
      if (b.inv <= 0) {
        b.hp -= s.dmg; b.inv = s.laser ? 0.25 : 0.05; r.events.push('bossHit'); r.score += 20;
        if (b.hp <= 0) { b.hp = 0; b.state = 'down'; b.st = 0; r.events.push('bossDown'); r.pellets.forEach((q) => { q.alive = false; }); }
      }
    }
  }
  if (p.dead > 0 || p.inv > 0) return;
  // a forgiving hitbox: a little inside your outline
  for (const f of r.foes) if (f.alive && f.awake && overlap(p.x + 3, p.y + 8, PW - 6, h - 10, f.x + 2, f.y + 2, FOE_W - 4, FOE_H - 4)) { die(r); return; }
  for (const q of r.pellets) if (q.alive && overlap(p.x + 3, p.y + 8, PW - 6, h - 10, q.x + 1, q.y + 1, 3, 3)) { q.alive = false; die(r); return; }
  const b = r.boss;
  if (b && b.state === 'fight' && overlap(p.x, p.y, PW, h, b.x + BOSS_BOX.x, b.y + BOSS_BOX.y, BOSS_BOX.w, BOSS_BOX.h)) die(r);
}

function die(r: Run) {
  const p = r.p;
  if (p.dead > 0 || r.cleared) return;
  r.lives--; p.dead = 1.1; p.vx = p.vy = 0; r.events.push('die');
  r.fx.push({ kind: 'boom', x: p.x - 6, y: p.y + 4, vx: 0, vy: 0, t: 0, life: 0.45 });
  burst(r, p.x + 6, p.y + 14, 10, '#F7B9CB');
}
function respawn(r: Run) {
  // back in at the left of the screen, as in the original: the first safe ground from there, with your blaster only
  const lv = r.st.lv;
  let x = Math.max(r.camX + 28, r.arenaLock ? lv.arena! + 24 : 0);
  const safe = (cx: number) => { const feet = groundBelow(r, cx + PW / 2, 0); const k = at(r, Math.floor((cx + PW / 2) / T), Math.floor(feet / T) - 1); return feet < ROWS * T && k !== HAZARD ? feet : -1; };
  let feet = safe(x);
  for (let k = 0; k < 60 && feet < 0; k++) { x += 8; feet = safe(x); }
  if (feet < 0) feet = 9 * T;
  r.p = newPlayer(x, feet);
  r.pellets.forEach((q) => { q.alive = false; });
  // critters right on top of you are cleared away
  for (const f of r.foes) if (f.alive && Math.abs(f.x - x) < 48) f.alive = false;
}
function burst(r: Run, x: number, y: number, n: number, c = '#FFFFFF') {
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; r.fx.push({ kind: 'spark', x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 20, t: 0, life: 0.4, c }); }
}
function tickFx(r: Run, dt: number) {
  for (const f of r.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.kind === 'spark') f.vy += 200 * dt; }
  if (r.fx.length) r.fx = r.fx.filter((f) => f.t < f.life);
}
