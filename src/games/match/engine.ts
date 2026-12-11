// Pastel Match's rules, kept apart from the screens: a 7 × 8 board of sweets, swaps that must make a row of three,
// matches of 4 leaving a striped sweet (clears its row) and 5 a rainbow sweet (clears every sweet of one kind),
// gravity and refills, and a reshuffle when no swap is left. Everything random comes from a seeded PRNG, so the
// Daily board is the same for the whole circle.

export const W = 7, H = 8, KINDS = 6, MOVES = 20;
export const RAINBOW = -1;
export const CHERRY = -2; // a cherry (drop levels): never matches, falls with the rest, and leaves at the bottom row

export type Special = 'none' | 'stripe' | 'rainbow';
/** A sweet; `id` stays with it as it moves, so the screen can animate it. Rainbow sweets have kind RAINBOW. */
export type Piece = { id: number; k: number; sp: Special };
export type Grid = (Piece | null)[];

/** mulberry32 seeded from a string hash: small, fast and the same on every phone. */
export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Rng = ReturnType<typeof rng>;

let nextId = 1;
const piece = (k: number, sp: Special = 'none'): Piece => ({ id: nextId++, k, sp });

export const at = (x: number, y: number) => y * W + x;
export const xy = (i: number) => [i % W, Math.floor(i / W)] as const;
export const adjacent = (a: number, b: number) => { const [ax, ay] = xy(a), [bx, by] = xy(b); return Math.abs(ax - bx) + Math.abs(ay - by) === 1; };
const kindAt = (g: Grid, x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -2 : g[at(x, y)]?.k ?? -2);

/** A fresh board with no rows of three and at least one swap to make. */
export function newBoard(r: Rng): Grid {
  for (;;) {
    const g: Grid = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let k: number;
      do k = Math.floor(r() * KINDS);
      while ((kindAt(g, x - 1, y) === k && kindAt(g, x - 2, y) === k) || (kindAt(g, x, y - 1) === k && kindAt(g, x, y - 2) === k));
      g.push(piece(k));
    }
    if (findMove(g)) return g;
  }
}

export type Run = { cells: number[]; horiz: boolean };
/** Every row or column of 3+ of one kind (rainbow sweets never match by colour). */
export function runs(g: Grid): Run[] {
  const out: Run[] = [];
  for (const horiz of [true, false]) {
    const outer = horiz ? H : W, inner = horiz ? W : H;
    for (let o = 0; o < outer; o++) {
      let start = 0;
      for (let i = 1; i <= inner; i++) {
        const k = (j: number) => (horiz ? kindAt(g, j, o) : kindAt(g, o, j));
        if (i < inner && k(i) === k(start) && k(start) >= 0) continue;
        if (i - start >= 3 && k(start) >= 0) out.push({ horiz, cells: Array.from({ length: i - start }, (_, n) => (horiz ? at(start + n, o) : at(o, start + n))) });
        start = i;
      }
    }
  }
  return out;
}

const swapped = (g: Grid, a: number, b: number) => { const n = g.slice(); [n[a], n[b]] = [n[b], n[a]]; return n; };
/** Does swapping a and b do anything? (A rainbow sweet always does.) */
export function swapWorks(g: Grid, a: number, b: number) {
  if (!g[a] || !g[b]) return false;
  if (g[a]!.sp === 'rainbow' || g[b]!.sp === 'rainbow') return true;
  const n = swapped(g, a, b);
  return runs(n).some((r) => r.cells.includes(a) || r.cells.includes(b));
}
/** A swap that works, or null if the board is stuck. */
export function findMove(g: Grid): [number, number] | null {
  for (let i = 0; i < W * H; i++) {
    const [x, y] = xy(i);
    if (x + 1 < W && swapWorks(g, i, i + 1)) return [i, i + 1];
    if (y + 1 < H && swapWorks(g, i, i + W)) return [i, i + W];
  }
  return null;
}

/** What one step of clearing did: cells emptied (with the sweet that was there), specials made, and stripe/rainbow blasts. */
export type Clear = { gone: { i: number; p: Piece }[]; made: { i: number; p: Piece }[]; blasts: { i: number; sp: Special }[] };

/** Clears a set of cells, setting off any striped or rainbow sweets caught in it (they set off each other in turn). */
function explode(g: Grid, start: Set<number>, keep: Set<number>, clear: Clear) {
  const todo = [...start], seen = new Set<number>();
  while (todo.length) {
    const i = todo.pop()!;
    if (seen.has(i) || keep.has(i)) continue;
    const p = g[i];
    seen.add(i);
    if (!p) continue;
    clear.gone.push({ i, p });
    if (p.sp === 'stripe') {
      clear.blasts.push({ i, sp: 'stripe' });
      const [, y] = xy(i);
      for (let x = 0; x < W; x++) todo.push(at(x, y));
    } else if (p.sp === 'rainbow') {
      // caught in a blast: it takes the most common kind with it
      const counts = new Array(KINDS).fill(0);
      g.forEach((q) => { if (q && q.k >= 0) counts[q.k]++; });
      const k = counts.indexOf(Math.max(...counts));
      clear.blasts.push({ i, sp: 'rainbow' });
      g.forEach((q, j) => { if (q?.k === k) todo.push(j); });
    }
  }
  for (const { i } of clear.gone) g[i] = null;
}

/** The swap itself when a rainbow sweet is in it: every sweet of the other's kind goes (two rainbows clear the board). */
export function rainbowSwap(g: Grid, a: number, b: number): { grid: Grid; clear: Clear } {
  const n = swapped(g, a, b);
  const rb = n[a]!.sp === 'rainbow' ? a : b, other = rb === a ? b : a;
  const ok = n[other]!.k;
  const targets = new Set<number>([rb]);
  n.forEach((q, j) => { if (q && (ok === RAINBOW || q.k === ok)) targets.add(j); });
  const clear: Clear = { gone: [], made: [], blasts: [{ i: rb, sp: 'rainbow' }] };
  // the rainbow itself is spent, so it doesn't go off again
  n[rb] = { ...n[rb]!, sp: 'none' };
  explode(n, targets, new Set(), clear);
  return { grid: n, clear };
}

/** One round of matching: clears every run, leaving a striped sweet for 4 and a rainbow for 5+, placed where you swapped
 *  if the run includes it. Returns null when nothing matches. */
export function clearRuns(g: Grid, moved: number[] = []): { grid: Grid; clear: Clear } | null {
  const rs = runs(g);
  if (!rs.length) return null;
  const n = g.slice();
  const clear: Clear = { gone: [], made: [], blasts: [] };
  const keep = new Set<number>(), made: { i: number; p: Piece }[] = [];
  for (const run of rs) {
    if (run.cells.length < 4) continue;
    const spot = run.cells.find((c) => moved.includes(c) && !keep.has(c)) ?? run.cells.find((c) => !keep.has(c) && n[c]?.sp === 'none') ?? run.cells[1];
    if (keep.has(spot)) continue;
    const sp: Special = run.cells.length >= 5 ? 'rainbow' : 'stripe';
    keep.add(spot);
    made.push({ i: spot, p: piece(sp === 'rainbow' ? RAINBOW : g[spot]!.k, sp) });
  }
  const all = new Set(rs.flatMap((run) => run.cells));
  // a special left in a run is set off before it's replaced
  for (const m of made) { const old = n[m.i]; if (old && old.sp !== 'none') { keep.delete(m.i); } }
  explode(n, all, keep, clear);
  for (const m of made) {
    const old = g[m.i];
    if (old && !clear.gone.some((x) => x.i === m.i)) clear.gone.push({ i: m.i, p: old });
    n[m.i] = m.p;
  }
  clear.made = made;
  return { grid: n, clear };
}

/** Gravity and refill: sweets fall into gaps and new ones drop in from above. `from` is how far each moved piece fell
 *  (in cells), keyed by id, so new sweets start above the board. */
export function settle(g: Grid, r: Rng, cherries = 0): { grid: Grid; fell: Map<number, number>; dropped: number } {
  const n: Grid = new Array(W * H).fill(null);
  const fell = new Map<number, number>();
  let dropped = 0;
  for (let x = 0; x < W; x++) {
    let y2 = H - 1;
    for (let y = H - 1; y >= 0; y--) {
      const p = g[at(x, y)];
      if (!p) continue;
      // a cherry on the bottom row with nothing under it has arrived: it leaves the board
      if (p.k === CHERRY && y2 === H - 1) { dropped++; continue; }
      n[at(x, y2)] = p;
      if (y2 !== y) fell.set(p.id, y2 - y);
      y2--;
    }
    const fresh = y2 + 1;
    for (let y = y2; y >= 0; y--) {
      // on a drop level, about one new sweet in 9 is a cherry while cherries are still wanted
      const p = cherries > 0 && y === 0 && r() < 0.12 ? piece(CHERRY) : piece(Math.floor(r() * KINDS));
      n[at(x, y)] = p;
      fell.set(p.id, fresh); // all the new ones in a column drop together from just above the board
    }
  }
  return { grid: n, fell, dropped };
}

/** Mixes the sweets up until there are no rows of three and at least one swap (a stuck board). */
export function shuffle(g: Grid, r: Rng): Grid {
  const fixed = g.map((p, i) => (p?.k === CHERRY ? i : -1)).filter((i) => i >= 0); // cherries stay put
  for (let tries = 0; tries < 200; tries++) {
    const ps = g.filter((p): p is Piece => !!p && p.k !== CHERRY);
    for (let i = ps.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ps[i], ps[j]] = [ps[j], ps[i]]; }
    const out: Grid = [];
    let k = 0;
    for (let i = 0; i < W * H; i++) out.push(fixed.includes(i) ? g[i] : ps[k++] ?? null);
    if (!runs(out).length && findMove(out)) return out;
  }
  return newBoard(r);
}

/** Points: 10 a sweet, times the cascade step (×1 for the swap's own match, ×2 for the first chain…), plus a bonus for making specials. */
export const points = (c: Clear, chain: number) => c.gone.length * 10 * chain + c.made.reduce((s, m) => s + (m.p.sp === 'rainbow' ? 100 : 40), 0);

/** Stars from the score in Daily sweets and Free play (20 moves). Set from what a good player reaches: about 4 in 5
 *  games get a star, 1 in 2 get two, 1 in 5 get three (the old 3200 was reached 2% of the time). */
export const STAR_AT = [1200, 1600, 2200];
export const starsFor = (score: number) => STAR_AT.filter((s) => score >= s).length;
