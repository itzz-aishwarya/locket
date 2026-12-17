// Snake Royale's rules (decision 100), kept apart from the screens and the room: up to four snakes on one 16 × 20 board of 22-px cells,
// petals to eat (grow one, 10 points), the odd gold star (grow three, 30 points), a point for every tick you survive.
// Hitting a wall or any snake (yours too) puts you out; last one slithering wins. Same code for the host's live sim
// and for solo play against the bots.
export const COLS = 16, ROWS = 20;
export type Dir = 'u' | 'd' | 'l' | 'r';
export const STEP: Record<Dir, [number, number]> = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const OPP: Record<Dir, Dir> = { u: 'd', d: 'u', l: 'r', r: 'l' };
export type Snake = { id: string; seat: number; cells: number[]; dir: Dir; next: Dir; alive: boolean; score: number; grow: number; bot: boolean; diedAt: number };
export type Food = { i: number; gold: boolean };
export type World = { tick: number; snakes: Snake[]; food: Food[]; seed: number; over: boolean; events: Ev[] };
export type Ev = { e: 'eat'; id: string; gold: boolean } | { e: 'die'; id: string } | { e: 'over' };

export const at = (x: number, y: number) => y * COLS + x;
export const xy = (i: number) => [i % COLS, Math.floor(i / COLS)] as const;
const rnd = (w: World) => ((w.seed = (w.seed * 16807) % 2147483647) - 1) / 2147483646;

/** Where each seat starts: the four corners, heading inwards, three cells long. */
const STARTS: [number, number, Dir][] = [[3, 4, 'r'], [COLS - 4, ROWS - 5, 'l'], [COLS - 4, 4, 'd'], [3, ROWS - 5, 'u']];
export function newWorld(players: { id: string; bot: boolean }[], seed: number): World {
  const snakes = players.slice(0, 4).map((p, seat) => {
    const [x, y, dir] = STARTS[seat], [dx, dy] = STEP[dir];
    return { id: p.id, seat, cells: [at(x, y), at(x - dx, y - dy), at(x - 2 * dx, y - 2 * dy)], dir, next: dir, alive: true, score: 0, grow: 0, bot: p.bot, diedAt: 0 };
  });
  const w: World = { tick: 0, snakes, food: [], seed: seed || 1, over: false, events: [] };
  for (let k = 0; k < 6; k++) spawnFood(w, k === 5);
  return w;
}

function free(w: World): number[] {
  const taken = new Set<number>();
  w.snakes.forEach((s) => s.alive && s.cells.forEach((c) => taken.add(c)));
  w.food.forEach((f) => taken.add(f.i));
  const out: number[] = [];
  for (let i = 0; i < COLS * ROWS; i++) if (!taken.has(i)) out.push(i);
  return out;
}
function spawnFood(w: World, gold: boolean) {
  const f = free(w);
  if (!f.length) return;
  w.food.push({ i: f[Math.floor(rnd(w) * f.length)], gold });
}

/** A player's wish for the next tick (no reversing into yourself). */
export function steer(w: World, id: string, d: Dir) {
  const s = w.snakes.find((q) => q.id === id);
  if (s && s.alive && d !== OPP[s.dir]) s.next = d;
}

/** The ms between ticks: a gentle start, a little faster as the round goes on (decision 101). */
export const tickMs = (tick: number) => Math.max(140, 230 - Math.floor(tick / 50) * 10);

/** One tick for everyone: the bots choose, heads move, food is eaten, crashes are settled. */
export function step(w: World) {
  if (w.over) return;
  w.events = [];
  w.tick++;
  for (const s of w.snakes) if (s.alive && s.bot) s.next = botDir(w, s);
  const heads = new Map<number, Snake[]>();
  const moves: { s: Snake; head: number; grows: boolean }[] = [];
  for (const s of w.snakes) {
    if (!s.alive) continue;
    s.dir = s.next;
    const [x, y] = xy(s.cells[0]), [dx, dy] = STEP[s.dir], nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) { s.alive = false; s.diedAt = w.tick; w.events.push({ e: 'die', id: s.id }); continue; }
    const head = at(nx, ny);
    const grows = s.grow > 0;
    moves.push({ s, head, grows });
    heads.set(head, [...(heads.get(head) ?? []), s]);
  }
  // bodies after this tick (tails move on unless growing)
  const body = new Map<number, Snake>();
  for (const { s, grows } of moves) {
    const cells = grows ? s.cells : s.cells.slice(0, -1);
    cells.forEach((c) => body.set(c, s));
  }
  for (const { s, head } of moves) {
    const clash = (heads.get(head)?.length ?? 0) > 1 || body.has(head);
    if (clash) { s.alive = false; s.diedAt = w.tick; w.events.push({ e: 'die', id: s.id }); }
  }
  for (const { s, head, grows } of moves) {
    if (!s.alive) continue;
    s.cells.unshift(head);
    if (grows) s.grow--; else s.cells.pop();
    s.score++;
    const fi = w.food.findIndex((f) => f.i === head);
    if (fi >= 0) {
      const f = w.food[fi]; w.food.splice(fi, 1);
      s.grow += f.gold ? 3 : 1; s.score += f.gold ? 30 : 10;
      w.events.push({ e: 'eat', id: s.id, gold: f.gold });
      spawnFood(w, rnd(w) < 0.15);
      if (w.food.length < 5) spawnFood(w, false);
    }
  }
  const alive = w.snakes.filter((s) => s.alive);
  if (alive.length <= (w.snakes.length > 1 ? 1 : 0)) { w.over = true; w.events.push({ e: 'over' }); }
}

/** Standings: the last alive first, then by when they fell and by score. */
export function standings(w: World): Snake[] {
  return [...w.snakes].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.diedAt - a.diedAt || b.score - a.score);
}

// ---------- the bots: head for the nearest food along safe cells, never into a dead end if a turn avoids it ----------
function botDir(w: World, s: Snake): Dir {
  const taken = new Set<number>();
  for (const q of w.snakes) if (q.alive) q.cells.slice(0, -1).forEach((c) => taken.add(c));
  const [hx, hy] = xy(s.cells[0]);
  const safe = (d: Dir) => { const [dx, dy] = STEP[d], x = hx + dx, y = hy + dy; return d !== OPP[s.dir] && x >= 0 && y >= 0 && x < COLS && y < ROWS && !taken.has(at(x, y)); };
  const room = (d: Dir) => { // how much open space lies that way (a short flood fill), so a bot avoids boxing itself in
    const [dx, dy] = STEP[d]; const start = at(hx + dx, hy + dy); const seen = new Set([start]); const q = [start]; let n = 0;
    while (q.length && n < 40) { const c = q.shift()!; n++; const [cx, cy] = xy(c); for (const [ex, ey] of Object.values(STEP)) { const x = cx + ex, y = cy + ey; if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue; const k = at(x, y); if (!taken.has(k) && !seen.has(k)) { seen.add(k); q.push(k); } } }
    return n;
  };
  const options = (['u', 'd', 'l', 'r'] as Dir[]).filter(safe);
  if (!options.length) return s.dir;
  let target: Food | null = null, best = 1e9;
  for (const f of w.food) { const [fx, fy] = xy(f.i); const dist = Math.abs(fx - hx) + Math.abs(fy - hy) - (f.gold ? 4 : 0); if (dist < best) { best = dist; target = f; } }
  const scored = options.map((d) => {
    const [dx, dy] = STEP[d]; let v = room(d) * 2;
    if (target) { const [fx, fy] = xy(target.i); v += 30 - (Math.abs(fx - (hx + dx)) + Math.abs(fy - (hy + dy))); }
    if (d === s.dir) v += 2;
    v += rnd(w) * 9; // a good wobble, so the bots blunder like people and don't all think alike
    return { d, v };
  });
  scored.sort((a, b) => b.v - a.v);
  return scored[0].d;
}
