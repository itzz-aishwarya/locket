// Catch the Petals: the rules, kept free of the screen so they read on their own. Positions are CSS px in the play area;
// the screen calls step() every frame and turns the events it returns into sounds and HUD updates.
import { currentScene, type Grid, type Scene, thingsFor } from './sprites';

export type Kind = 'petal' | 'blossom' | 'daisy' | 'strawberry' | 'apple' | 'gold' | 'ladybird' | 'bee';
type Spec = { grid: Grid; pts: number; bug?: boolean; speed: number; sway: number };
/** What falls: each kind's art (in this phone's theme), points, speed and sway. */
const kindsFor = (scene: Scene): Record<Kind, Spec> => {
  const t = thingsFor(scene);
  return {
    petal: { grid: t.petal, pts: 1, speed: 70, sway: 34 },
    blossom: { grid: t.blossom, pts: 1, speed: 85, sway: 16 },
    daisy: { grid: t.daisy, pts: 1, speed: 85, sway: 16 },
    strawberry: { grid: t.fruitA, pts: 2, speed: 105, sway: 0 },
    apple: { grid: t.fruitB, pts: 2, speed: 110, sway: 0 },
    gold: { grid: t.gold, pts: 5, speed: 100, sway: 10 },
    ladybird: { grid: t.bugA, pts: 0, bug: true, speed: 90, sway: 0 },
    bee: { grid: t.bugB[0], pts: 0, bug: true, speed: 80, sway: 70 },
  };
};
const cache = new Map<Scene, Record<Kind, Spec>>();
/** The kinds for the scene chosen on the start panel. */
export function kinds(): Record<Kind, Spec> {
  const sc = currentScene();
  let k = cache.get(sc);
  if (!k) { k = kindsFor(sc); cache.set(sc, k); }
  return k;
}
/** CSS px per art px for falling things (the avatar is drawn at 2×, the items a touch bigger so they read on a phone). */
export const Z = 3;
export const size = (k: Kind) => ({ w: kinds()[k].grid[0].length * Z, h: kinds()[k].grid.length * Z });

export type Item = { kind: Kind; x: number; y: number; vy: number; phase: number };
export type Fx = { x: number; y: number; vx: number; vy: number; life: number; max: number; text?: string; colour: string; sparkle?: boolean };
export type World = {
  w: number; h: number; // play area
  catchY: number; groundY: number; reach: number; // basket rim, the grass line, half the basket's catching width
  t: number; // seconds played
  spawnIn: number;
  items: Item[];
  fx: Fx[];
  score: number; streak: number; mult: number; lives: number;
  hurt: number; // seconds of flashing after a bug
  px: number; tx: number; // where you are, and where you're heading
};
export type Event = { e: 'catch'; kind: Kind; pts: number } | { e: 'bug' } | { e: 'miss' } | { e: 'combo'; mult: number } | { e: 'over' };

export const LIVES = 3;
export function newWorld(w: number, h: number, catchY: number, groundY: number, reach: number): World {
  return { w, h, catchY, groundY, reach, t: 0, spawnIn: 0.6, items: [], fx: [], score: 0, streak: 0, mult: 1, lives: LIVES, hurt: 0, px: w / 2, tx: w / 2 };
}

/** The combo multiplier for a streak of catches: ×2 from 5 in a row, ×3 from 12. */
export const multFor = (streak: number) => (streak >= 12 ? 3 : streak >= 5 ? 2 : 1);
/** How hard it is after t seconds: fall speed ×, seconds between drops, and the share of bugs. It starts gentle (no
 *  bugs for the first 10 s, so you learn what's what) and builds slowly over about two minutes. */
export const pace = (t: number) => ({ speed: Math.min(1.9, 1 + t / 90), gap: Math.max(0.42, 1.1 - t * 0.007), bugs: t < 10 ? 0 : Math.min(0.25, 0.06 + (t - 10) * 0.0025) });

function pick(t: number, r: () => number): Kind {
  const { bugs } = pace(t), x = r();
  if (x < 0.03) return 'gold';
  if (x < bugs) return r() < 0.55 ? 'ladybird' : 'bee';
  if (x < 0.25 + bugs) return r() < 0.5 ? 'strawberry' : 'apple';
  const y = r();
  return y < 0.45 ? 'petal' : y < 0.75 ? 'blossom' : 'daisy';
}

/** Drops something new somewhere along the top. */
export function spawn(world: World, kind: Kind, r: () => number) {
  const { w, h } = size(kind), m = w / 2 + 6;
  world.items.push({ kind, x: m + r() * (world.w - 2 * m), y: -h / 2, vy: kinds()[kind].speed * (0.9 + r() * 0.2), phase: r() * Math.PI * 2 });
}

function burst(world: World, x: number, y: number, colour: string, n: number, r: () => number, sparkle = false) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.5, v = 60 + r() * 90;
    world.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: 0.5 + r() * 0.3, colour, sparkle });
  }
}
const say = (world: World, x: number, y: number, text: string, colour: string) => world.fx.push({ x, y, vx: 0, vy: -55, life: 0, max: 0.9, text, colour });

/** Moves the world on by dt seconds (playing only); returns what happened, for sounds and the HUD. */
export function step(world: World, dt: number, r: () => number = Math.random): Event[] {
  const out: Event[] = [];
  world.t += dt;
  world.hurt = Math.max(0, world.hurt - dt);
  const p = pace(world.t);

  world.spawnIn -= dt;
  if (world.spawnIn <= 0) {
    spawn(world, pick(world.t, r), r);
    world.spawnIn = p.gap * (0.75 + r() * 0.5);
  }

  const left = world.px - world.reach, right = world.px + world.reach;
  world.items = world.items.filter((it) => {
    const spec = kinds()[it.kind], { w } = size(it.kind);
    const before = it.y;
    it.y += it.vy * p.speed * dt;
    if (spec.sway) it.x = Math.min(world.w - w / 2, Math.max(w / 2, it.x + Math.cos(world.t * (it.kind === 'bee' ? 3 : 2) + it.phase) * spec.sway * dt));
    // caught: its middle drops past the basket rim while it's over the basket (the basket is drawn in front, so it falls in)
    if (before <= world.catchY && it.y > world.catchY && it.x + w * 0.3 > left && it.x - w * 0.3 < right) {
      if (spec.bug) {
        if (world.hurt > 0) return true; // still flashing from the last bug: it passes through
        world.lives -= 1;
        world.streak = 0;
        world.mult = 1;
        world.hurt = 1;
        burst(world, it.x, world.catchY, '#F0607A', 6, r);
        out.push({ e: 'bug' });
        if (world.lives <= 0) out.push({ e: 'over' });
      } else {
        world.streak += 1;
        const m = multFor(world.streak);
        if (m > world.mult) out.push({ e: 'combo', mult: m });
        world.mult = m;
        const pts = spec.pts * m;
        world.score += pts;
        burst(world, it.x, world.catchY, it.kind === 'gold' ? '#FFD86A' : it.kind === 'strawberry' || it.kind === 'apple' ? '#F0607A' : '#F7B9CB', it.kind === 'gold' ? 14 : 5, r, it.kind === 'gold');
        say(world, it.x, world.catchY - 18, `+${pts}`, it.kind === 'gold' ? '#FFD86A' : '#FFFBF6');
        out.push({ e: 'catch', kind: it.kind, pts });
      }
      return false;
    }
    if (it.y > world.groundY) { // it lands in the grass
      if (!spec.bug && world.streak > 0) { world.streak = 0; world.mult = 1; out.push({ e: 'miss' }); }
      return false;
    }
    return true;
  });

  world.fx = world.fx.filter((f) => {
    f.life += dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (!f.text) f.vy += 260 * dt; // bits fall back; the score text just floats up
    return f.life < f.max;
  });
  return out;
}

/** The idle drift behind the start and end panels: only petals and flowers, no catching. */
export function drift(world: World, dt: number, r: () => number = Math.random) {
  world.t += dt;
  world.spawnIn -= dt;
  if (world.spawnIn <= 0) {
    const y = r();
    spawn(world, y < 0.5 ? 'petal' : y < 0.75 ? 'blossom' : 'daisy', r);
    world.spawnIn = 0.7 + r() * 0.6;
  }
  world.items = world.items.filter((it) => {
    const spec = kinds()[it.kind];
    it.y += it.vy * 0.6 * dt;
    it.x += Math.cos(world.t * 2 + it.phase) * spec.sway * dt;
    return it.y - size(it.kind).h / 2 < world.groundY;
  });
  world.fx = world.fx.filter((f) => { f.life += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (!f.text) f.vy += 260 * dt; return f.life < f.max; });
}
