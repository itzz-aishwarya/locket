// Wrap It Up! (decisions 71–73): a girly Shove It. Push every gift onto a heart; push only, never pull, one gift at a time.
// Levels are Sokoban text rows (games/shove/levels.txt), checked by games/shove/solve.py, which also sets par.
import DAILY from './daily.json';
import LEVELS from './levels.json';
import WORLDS_JSON from './worlds.json';

export type Puzzle = { id: string; name: string; rows: string[]; par: number };
import { isBoy } from '../ui/theme';

export type Dir = 'u' | 'd' | 'l' | 'r';
export const STEP: Record<Dir, [number, number]> = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

/** World 1 · Gift shop: ids 1-1 … 1-10, made by hand (games/shove/levels.txt). */
export const WORLD1: Puzzle[] = (LEVELS as Omit<Puzzle, 'id'>[]).map((l, i) => ({ ...l, id: `1-${i + 1}` }));
/** The worlds; 2–5 come from games/shove/gen_worlds.py. A world opens when you finish the one before it. */
export type World = { n: number; name: string; levels: Puzzle[]; colour: string; thing: string };
const COLOURS = ['#FCDCE6', '#FFE6A1', '#C3E8D2', '#C7E3F7', '#CBB4EE'];
// what each world pushes onto its hearts (the art is in games/shove/gen_items.py)
const THINGS = ['gift', 'treat', 'flower pot', 'toy', 'treasure'];
// the boy theme (decision 96): the same puzzles as Cargo Crew, crates onto X marks in five boy worlds
const BOY_WORLD_NAMES = ['Cargo Bay', 'Pirate Hold', 'Jungle Camp', 'Robot Factory', 'Space Dock'];
export const gameName = () => (isBoy() ? 'Cargo Crew' : 'Wrap It Up!');
export const worldName = (w: World) => (isBoy() ? BOY_WORLD_NAMES[w.n - 1] : w.name);
export const thingName = (w: World) => (isBoy() ? 'crate' : w.thing);
export const dailyName = () => (isBoy() ? 'Daily crate' : 'Daily gift');
/** The words the screens use: the thing you push and the spot it goes on. */
export const words = () => (isBoy() ? { thing: 'crate', things: 'crates', spot: 'an X', done: 'loaded', Done: 'Loaded' } : { thing: 'gift', things: 'gifts', spot: 'a heart', done: 'wrapped', Done: 'Wrapped' });
export const WORLDS: World[] = [
  { n: 1, name: 'Gift shop', levels: WORLD1, colour: COLOURS[0], thing: THINGS[0] },
  ...(WORLDS_JSON as { name: string; levels: Omit<Puzzle, 'id'>[] }[]).map((w, i) => ({
    n: i + 2, name: w.name, colour: COLOURS[i + 1], thing: THINGS[i + 1],
    levels: w.levels.map((l, j) => ({ ...l, id: `${i + 2}-${j + 1}` })),
  })),
];
export const ALL_LEVELS = WORLDS.flatMap((w) => w.levels);
export const levelById = (id: string) => ALL_LEVELS.find((l) => l.id === id) ?? null;
/** The world a puzzle belongs to (the Daily gift is drawn in World 1's colours). */
export const worldOf = (id: string) => WORLDS.find((w) => String(w.n) === id.split('-')[0]) ?? WORLDS[0];

/** Today's Daily gift: the same puzzle for the whole circle, a new one at midnight. */
export const today = () => new Date().toLocaleDateString('en-CA');
export function dailyFor(day = today()): Puzzle {
  const n = Math.round((Date.parse(day) - Date.parse('2026-01-01')) / 86_400_000);
  const pool = DAILY as Omit<Puzzle, 'id'>[];
  const p = pool[((n % pool.length) + pool.length) % pool.length];
  return { ...p, id: `daily:${day}`, name: 'Daily gift' };
}

// ---------- the board ----------
export type Board = { w: number; h: number; walls: Set<number>; spots: Set<number>; inside: Set<number> };
export type State = { me: number; boxes: number[]; moves: number; pushes: number; facing: Dir; past: { me: number; boxes: number[]; pushes: number; facing: Dir }[] };

export function load(p: Puzzle): { board: Board; state: State } {
  const h = p.rows.length, w = Math.max(...p.rows.map((r) => r.length));
  const walls = new Set<number>(), spots = new Set<number>(), boxes: number[] = [];
  let me = 0;
  p.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const i = y * w + x;
    if (ch === '#') walls.add(i);
    if ('.*+'.includes(ch)) spots.add(i);
    if ('$*'.includes(ch)) boxes.push(i);
    if ('@+'.includes(ch)) me = i;
  }));
  // the room: every cell the girl can reach (spaces outside the walls are not drawn)
  const inside = new Set([me]), todo = [me];
  while (todo.length) {
    const i = todo.pop()!, x = i % w, y = Math.floor(i / w);
    for (const [dx, dy] of Object.values(STEP)) {
      const nx = x + dx, ny = y + dy, n = ny * w + nx;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && !walls.has(n) && !inside.has(n)) { inside.add(n); todo.push(n); }
    }
  }
  return { board: { w, h, walls, spots, inside }, state: { me, boxes, moves: 0, pushes: 0, facing: 'd', past: [] } };
}

/** One step: walk, or push the gift in front if the cell behind it is free. Null if blocked. */
export function move(b: Board, s: State, d: Dir): State | null {
  const [dx, dy] = STEP[d];
  const x = s.me % b.w, y = Math.floor(s.me / b.w);
  const n = (y + dy) * b.w + (x + dx);
  if (b.walls.has(n) || !b.inside.has(n)) return null;
  const k = s.boxes.indexOf(n);
  let boxes = s.boxes, pushes = s.pushes;
  if (k >= 0) {
    const n2 = (y + 2 * dy) * b.w + (x + 2 * dx);
    if (b.walls.has(n2) || !b.inside.has(n2) || s.boxes.includes(n2)) return null;
    boxes = s.boxes.slice(); boxes[k] = n2; pushes++;
  }
  return { me: n, boxes, moves: s.moves + 1, pushes, facing: d, past: [...s.past, { me: s.me, boxes: s.boxes, pushes: s.pushes, facing: s.facing }] };
}

/** Undo takes the move back, and it no longer counts. */
export function undo(s: State): State {
  const last = s.past[s.past.length - 1];
  if (!last) return s;
  return { ...last, moves: s.moves - 1, past: s.past.slice(0, -1) };
}

export const wrapped = (b: Board, s: State) => s.boxes.filter((i) => b.spots.has(i)).length;
export const solved = (b: Board, s: State) => s.boxes.every((i) => b.spots.has(i));
/** 3 stars at par (the fewest moves possible), 2 within par + 50%, 1 for solving. */
export const starsFor = (moves: number, par: number) => (moves <= par ? 3 : moves <= Math.ceil(par * 1.5) ? 2 : 1);

// ---------- progress on this phone ----------
type Saved = { best: Record<string, number>; posted: Record<string, true>; done: number[] };
const KEY = 'locket.wrap.v1';
let saved: Saved = (() => { try { return { best: {}, posted: {}, done: [], ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { best: {}, posted: {}, done: [] }; } })();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* ignore */ } };

export const best = (id: string): number | undefined => saved.best[id];
/** Records a finish; true if it beat the previous best. */
export function record(id: string, moves: number) {
  const prev = saved.best[id];
  if (prev !== undefined && prev <= moves) return false;
  saved = { ...saved, best: { ...saved.best, [id]: moves } }; keep();
  return true;
}
export const stars = (p: Puzzle) => { const m = best(p.id); return m === undefined ? 0 : starsFor(m, p.par); };
export const totalStars = () => ALL_LEVELS.reduce((n, l) => n + stars(l), 0);
export const levelsDone = () => ALL_LEVELS.filter((l) => best(l.id) !== undefined).length;
/** A world opens once every level of the world before it is finished (stars don't matter). */
export const worldOpen = (w: World) => w.n === 1 || WORLDS[w.n - 2].levels.every((l) => best(l.id) !== undefined);
/** A level opens when its world is open and the level before it is solved. */
export function isOpen(p: Puzzle) {
  const w = worldOf(p.id), i = w.levels.indexOf(p);
  return worldOpen(w) && (i === 0 || best(w.levels[i - 1].id) !== undefined);
}
/** Has today's Daily gift result been posted to the group chat? */
export const wasPosted = (day: string) => !!saved.posted[day];
export const markPosted = (day: string) => { saved = { ...saved, posted: { ...saved.posted, [day]: true } }; keep(); };
/** Challenges from friends already played (chat message ids). */
export const challengeDone = (id: number) => saved.done.includes(id);
export const markChallengeDone = (id: number) => { if (!challengeDone(id)) { saved = { ...saved, done: [...saved.done, id].slice(-200) }; keep(); } };

// ---------- challenges travel as chat messages with a tag the chat shows as a card ----------
const TAG = /\s*\[wrap:([\w-]+):(\d+)\]\s*$/;
export const challengeText = (p: Puzzle, moves: number) => `🎁 Beat my ${moves} moves on ${p.id} · ${p.name}! [wrap:${p.id}:${moves}]`;
export function readChallenge(text: string): { level: Puzzle; moves: number } | null {
  const m = TAG.exec(text);
  const level = m && levelById(m[1]);
  return level ? { level, moves: Number(m![2]) } : null;
}

// ---------- tap to walk: the shortest way to a cell, around the gifts (pushing is always the player's) ----------
const cellsAround = (b: Board, i: number) => (Object.entries(STEP) as [Dir, [number, number]][]).flatMap(([d, [dx, dy]]) => {
  const x = (i % b.w) + dx, y = Math.floor(i / b.w) + dy;
  return x >= 0 && y >= 0 && x < b.w && y < b.h ? [[d, y * b.w + x] as const] : [];
});

/** The shortest walk from `from` to `to` around walls and gifts, or null if there's no way. */
export function walkPath(b: Board, boxes: number[], from: number, to: number): Dir[] | null {
  if (from === to) return [];
  const prev = new Map<number, [number, Dir]>([[from, [from, 'u']]]), q = [from];
  while (q.length) {
    const i = q.shift()!;
    for (const [d, n] of cellsAround(b, i)) {
      if (prev.has(n) || !b.inside.has(n) || boxes.includes(n)) continue;
      prev.set(n, [i, d]);
      if (n === to) {
        const path: Dir[] = [];
        for (let c = to; c !== from; c = prev.get(c)![0]) path.unshift(prev.get(c)![1]);
        return path;
      }
      q.push(n);
    }
  }
  return null;
}

// ---------- co-op (decision 73d): two of you on one board; each moves their own avatar, and you block each other ----------
export type Duo = { pos: [number, number]; boxes: number[]; facing: [Dir, Dir]; moves: number };
export type Act = { who: 0 | 1; d: Dir };

/** Where the second player starts: the free cell nearest the first (not on a gift or a heart). */
export function secondStart(b: Board, s: State): number {
  const q = [s.me], seen = new Set(q);
  while (q.length) {
    const i = q.shift()!;
    if (i !== s.me && !s.boxes.includes(i) && !b.spots.has(i)) return i;
    for (const [, n] of cellsAround(b, i)) if (b.inside.has(n) && !seen.has(n)) { seen.add(n); q.push(n); }
  }
  return s.me;
}
export const duoStart = (b: Board, s: State): Duo => ({ pos: [s.me, secondStart(b, s)], boxes: s.boxes, facing: ['d', 'd'], moves: 0 });

/** One player's step: walk, or push a gift that has a free cell behind it (the other player counts as a wall). */
export function duoMove(b: Board, s: Duo, a: Act): Duo | null {
  const mate = s.pos[1 - a.who];
  const one: State = { me: s.pos[a.who], boxes: s.boxes, moves: s.moves, pushes: 0, facing: a.d, past: [] };
  const [dx, dy] = STEP[a.d], x = one.me % b.w, y = Math.floor(one.me / b.w);
  if ((y + dy) * b.w + x + dx === mate || (s.boxes.includes((y + dy) * b.w + x + dx) && (y + 2 * dy) * b.w + x + 2 * dx === mate)) return null;
  const n = move(b, one, a.d);
  if (!n) return null;
  const pos: [number, number] = [...s.pos]; pos[a.who] = n.me;
  const facing: [Dir, Dir] = [...s.facing]; facing[a.who] = a.d;
  return { pos, boxes: n.boxes, facing, moves: s.moves + 1 };
}
/** The board after a list of moves (both phones replay the host's list, so they always agree). */
export const replay = (b: Board, start: Duo, acts: Act[]) => acts.reduce((s, a) => duoMove(b, s, a) ?? s, start);

