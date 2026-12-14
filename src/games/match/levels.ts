// Pastel Match's levels (decision 86): 20 levels in 4 worlds, each with a goal and a move budget. Stars come from the
// moves you have left when the goal is met. The goal tracker is pure: feed it each round of clearing and it says how far
// along you are. Move budgets were set by simulation (node_modules/.cache/matchtest/levels.mjs), not by guesswork: a
// player who picks the best swap each time clears each level roughly 3 games in 4. (A 'drop' goal, bringing cherries
// to the bottom, exists in the engine but no level uses it: on a 7-wide board the player gets too few chances to aim a
// cherry down, so it tested at 5-15% clear however it was tuned.)
import { CHERRY, type Clear, type Grid } from './engine';
import type { SetId } from './art';

export type Goal =
  | { t: 'score'; n: number }                 // reach n points
  | { t: 'collect'; k: number; n: number }    // clear n sweets of kind k
  | { t: 'special'; n: number }               // make n striped or rainbow sweets
  | { t: 'combo'; n: number }                 // make n cascades (a clear that follows a clear)
  | { t: 'jelly'; n: number }                 // clear the jelly under n cells (matching on a cell clears its jelly)
  | { t: 'drop'; n: number };                 // bring n cherries to the bottom

export type LevelDef = { id: string; world: number; n: number; name: string; goal: Goal; moves: number; jelly?: number[]; set: SetId };

export const WORLDS = [
  { n: 1, name: 'Macaron Café', colour: '#FCDCE6', set: 'sweets' as SetId },
  { n: 2, name: 'Candy Garden', colour: '#D7F1E2', set: 'sweets' as SetId },
  { n: 3, name: 'Cupcake Tower', colour: '#FFE6A1', set: 'sweets' as SetId },
  { n: 4, name: 'Rainbow Parlour', colour: '#DCCBF2', set: 'sweets' as SetId },
  { n: 5, name: 'Crystal Cave', colour: '#D3E7F7', set: 'gems' as SetId },
  { n: 6, name: 'Lava Mine', colour: '#FFD6A8', set: 'gems' as SetId },
  { n: 7, name: 'Ice Vault', colour: '#E4F0FA', set: 'gems' as SetId },
  { n: 8, name: 'Star Forge', colour: '#C9D8EE', set: 'gems' as SetId },
];
export const worlds = () => WORLDS;
export const levelName = (l: LevelDef) => l.name;
/** The Daily alternates: sweets on even days, gems on odd. */
export const dailySet = (day: string): SetId => (Number(day.slice(-2)) % 2 ? 'gems' : 'sweets');

// jelly layouts, as cell indices on the 7 × 8 board
const row = (y: number) => Array.from({ length: 7 }, (_, x) => y * 7 + x);
const rows = (...ys: number[]) => ys.flatMap(row);
const heart = [9, 11, 15, 16, 17, 18, 19, 22, 23, 24, 25, 26, 30, 31, 32, 38, 39, 40, 45, 46, 52]; // a heart shape
const box = (x0: number, y0: number, w: number, h: number) => Array.from({ length: w * h }, (_, i) => (y0 + Math.floor(i / w)) * 7 + x0 + (i % w));

const L = (world: number, n: number, name: string, goal: Goal, moves: number, jelly?: number[]): LevelDef => ({ id: `${world}-${n}`, world, n, name, goal, moves, jelly, set: world > 4 ? 'gems' : 'sweets' });

export const LEVELS: LevelDef[] = [
  // World 1 · Macaron Café: learn to match, then to collect
  L(1, 1, 'First bite', { t: 'score', n: 500 }, 14),
  L(1, 2, 'Pink please', { t: 'collect', k: 0, n: 12 }, 16),
  L(1, 3, 'Sweet hearts', { t: 'collect', k: 1, n: 15 }, 18),
  L(1, 4, 'Tidy tray', { t: 'score', n: 1100 }, 18),
  L(1, 5, 'Café rush', { t: 'collect', k: 3, n: 18 }, 20),
  // World 2 · Candy Garden: specials and chains
  L(2, 1, 'Stripey', { t: 'special', n: 2 }, 16),
  L(2, 2, 'Daisy chain', { t: 'combo', n: 4 }, 18),
  L(2, 3, 'Bow collector', { t: 'collect', k: 2, n: 20 }, 22),
  L(2, 4, 'Three stripes', { t: 'special', n: 4 }, 20),
  L(2, 5, 'Garden party', { t: 'score', n: 1800 }, 22),
  // World 3 · Cupcake Tower: jelly
  L(3, 1, 'Jelly top', { t: 'jelly', n: 14 }, 18, rows(0, 1)),
  L(3, 2, 'Jelly middle', { t: 'jelly', n: 14 }, 18, rows(3, 4)),
  L(3, 3, 'Sweetheart', { t: 'jelly', n: heart.length }, 22, heart),
  L(3, 4, 'Cookie corners', { t: 'jelly', n: 12 }, 26, [...box(0, 0, 3, 2), ...box(4, 0, 3, 2)]),
  L(3, 5, 'Full tray', { t: 'jelly', n: 28 }, 28, rows(2, 3, 4, 5)),
  // World 4 · Rainbow Parlour: everything mixed, and the biggest goals
  L(4, 1, 'Flower bed', { t: 'collect', k: 5, n: 22 }, 24),
  L(4, 2, 'Rainbow maker', { t: 'special', n: 5 }, 24),
  L(4, 3, 'Cascade', { t: 'combo', n: 8 }, 26),
  L(4, 4, 'Star bakery', { t: 'collect', k: 4, n: 24 }, 26),
  L(4, 5, 'Grand opening', { t: 'score', n: 2600 }, 28),
  // ---- World 5 · Crystal Cave: the gems arrive; the same ideas with bigger numbers ----
  L(5, 1, 'First spark', { t: 'score', n: 1400 }, 22),
  L(5, 2, 'Ruby run', { t: 'collect', k: 0, n: 20 }, 24),
  L(5, 3, 'Sapphire streak', { t: 'collect', k: 1, n: 22 }, 26),
  L(5, 4, 'Stripe seam', { t: 'special', n: 3 }, 20),
  L(5, 5, 'Cave-in', { t: 'combo', n: 6 }, 24),
  // ---- World 6 · Lava Mine ----
  L(6, 1, 'Lava top', { t: 'jelly', n: 14 }, 23, rows(0, 1)),
  L(6, 2, 'Emerald vein', { t: 'collect', k: 2, n: 24 }, 29),
  L(6, 3, 'Three stripes', { t: 'special', n: 5 }, 28),
  L(6, 4, 'Lava middle', { t: 'jelly', n: 14 }, 23, rows(3, 4)),
  L(6, 5, 'Eruption', { t: 'score', n: 2200 }, 32),
  // ---- World 7 · Ice Vault ----
  L(7, 1, 'Ice corners', { t: 'jelly', n: 12 }, 26, [...box(0, 0, 3, 2), ...box(4, 0, 3, 2)]),
  L(7, 2, 'Topaz chill', { t: 'collect', k: 3, n: 26 }, 31),
  L(7, 3, 'Ice crystal', { t: 'jelly', n: heart.length }, 27, heart),
  L(7, 4, 'Cold chain', { t: 'combo', n: 8 }, 28),
  L(7, 5, 'Full freeze', { t: 'jelly', n: 28 }, 33, rows(2, 3, 4, 5)),
  // ---- World 8 · Star Forge ----
  L(8, 1, 'Amethyst bed', { t: 'collect', k: 4, n: 28 }, 33),
  L(8, 2, 'Prism maker', { t: 'special', n: 6 }, 31),
  L(8, 3, 'Meteor shower', { t: 'collect', k: 5, n: 28 }, 34),
  L(8, 4, 'Cascade forge', { t: 'combo', n: 10 }, 33),
  L(8, 5, 'Grand blast', { t: 'score', n: 2800 }, 36),
];
export const levelById = (id: string) => LEVELS.find((l) => l.id === id) ?? null;

// ---------- the goal tracker ----------
export type Progress = { done: number; need: number };

/** How a level stands: `done` towards `need`. */
export function progressOf(goal: Goal, state: { score: number; collected: number[]; specials: number; combos: number; jellyLeft: number; dropped: number }): Progress {
  switch (goal.t) {
    case 'score': return { done: Math.min(state.score, goal.n), need: goal.n };
    case 'collect': return { done: Math.min(state.collected[goal.k] ?? 0, goal.n), need: goal.n };
    case 'special': return { done: Math.min(state.specials, goal.n), need: goal.n };
    case 'combo': return { done: Math.min(state.combos, goal.n), need: goal.n };
    case 'jelly': return { done: goal.n - state.jellyLeft, need: goal.n };
    case 'drop': return { done: Math.min(state.dropped, goal.n), need: goal.n };
  }
}
export const goalMet = (p: Progress) => p.done >= p.need;

/** The goal in words, for the level card and the HUD. */
export function goalText(goal: Goal, sweetNames: string[]): string {
  switch (goal.t) {
    case 'score': return `Score ${goal.n}`;
    case 'collect': return `Collect ${goal.n} ${sweetNames[goal.k]}s`;
    case 'special': return `Make ${goal.n} special sweets`;
    case 'combo': return `Make ${goal.n} cascades`;
    case 'jelly': return `Clear all the jelly`;
    case 'drop': return `Drop ${goal.n} cherries`;
  }
}

/** Stars for a cleared level from the moves left: 3 with a third or more of the budget unused, 2 with a sixth. */
export const levelStars = (moves: number, left: number) => (left >= moves / 3 ? 3 : left >= moves / 6 ? 2 : 1);

/** Updates the counters from one round of clearing. */
export function count(c: Clear, chain: number, st: { collected: number[]; specials: number; combos: number; jelly: Set<number> }) {
  for (const q of c.gone) { if (q.p.k >= 0) st.collected[q.p.k] = (st.collected[q.p.k] ?? 0) + 1; st.jelly.delete(q.i); }
  st.specials += c.made.length;
  if (chain >= 2) st.combos++;
}

/** How many cherries a drop level still needs on the board (so refills know whether to add any). */
export const cherriesWanted = (goal: Goal, g: Grid, dropped: number) => (goal.t === 'drop' ? Math.max(0, goal.n - dropped - g.filter((p) => p?.k === CHERRY).length) : 0);
