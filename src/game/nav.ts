// Walkable map of the garden (decision 35): plots, the pond, the cottage, tree trunks and the fence are solid.
// A* on a 16 px grid (8 directions, no corner cutting), then string-pulled into straight runs.
import { PLOTS, WORLD_H, WORLD_W } from '../constants';

const C = 16;
const GW = WORLD_W / C;
const GH = WORLD_H / C;

export type Rect = [number, number, number, number];
/** Trees and bushes in world_sway.png (art px: canopy centre x, y, radius). The trunk sits at y + r. */
export const TREES = [[24, 160, 14], [612, 190, 13], [590, 316, 15], [26, 312, 12], [130, 318, 11], [470, 330, 12], [618, 120, 10]];
const rects: Rect[] = [
  [0, 0, WORLD_W, 30], [0, 0, 22, WORLD_H], [WORLD_W - 22, 0, WORLD_W, WORLD_H], [0, WORLD_H - 26, WORLD_W, WORLD_H], // fence
  [116, 36, 224, 140], // cottage
  ...PLOTS.map((p): Rect => [p.x - 10, p.y - 10, p.x + 122, p.y + 118]),
  // tree trunks (art px: x, y, canopy radius)
  ...TREES.map(
    ([x, y, r]): Rect => [x * 2 - 16, (y + r) * 2 - 22, x * 2 + 16, (y + r) * 2 + 10],
  ),
];

export function isBlocked(x: number, y: number) {
  const px = (x - 1120) / 112, py = (y - 140) / 72;
  if (px * px + py * py <= 1) return true; // pond and its shore
  const inside = ([x0, y0, x1, y1]: Rect) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  return rects.some(inside) || solids.some(inside);
}

// Things that come and go: decorations you buy and the friend you are visiting.
let solids: Rect[] = [];
const blocked: boolean[] = [];
function buildGrid() {
  blocked.length = 0;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) blocked.push(isBlocked(i * C + C / 2, j * C + C / 2));
}
export function setSolids(r: Rect[]) {
  solids = r;
  buildGrid();
}
buildGrid();

type Cell = [number, number];
const key = ([x, y]: Cell) => y * GW + x;
const free = (c: Cell) => c[0] >= 0 && c[1] >= 0 && c[0] < GW && c[1] < GH && !blocked[key(c)];
const cellOf = (x: number, y: number): Cell => [Math.max(0, Math.min(GW - 1, Math.floor(x / C))), Math.max(0, Math.min(GH - 1, Math.floor(y / C)))];

function nearestFree(c: Cell): Cell {
  if (free(c)) return c;
  for (let r = 1; r < 40; r++) {
    let best: Cell | null = null, bd = Infinity;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const n: Cell = [c[0] + dx, c[1] + dy];
      const d = dx * dx + dy * dy;
      if (free(n) && d < bd) { bd = d; best = n; }
    }
    if (best) return best;
  }
  return c;
}

export function lineFree(x0: number, y0: number, x1: number, y1: number) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let k = 0; k <= n; k++) if (isBlocked(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n)) return false;
  return true;
}

/** Waypoints (world px) from (sx, sy) toward (tx, ty), stopping at the nearest walkable spot. Empty when unreachable. */
export function findPath(sx: number, sy: number, tx: number, ty: number): [number, number][] {
  const s = nearestFree(cellOf(sx, sy)), g = nearestFree(cellOf(tx, ty));
  let end: [number, number] = [g[0] * C + C / 2, g[1] * C + C / 2];
  if (!isBlocked(tx, ty) && free(cellOf(tx, ty))) end = [tx, ty];

  const h = (c: Cell) => { const dx = Math.abs(c[0] - g[0]), dy = Math.abs(c[1] - g[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  const open = new Map<number, Cell>([[key(s), s]]);
  const gs = new Map<number, number>([[key(s), 0]]), fs = new Map<number, number>([[key(s), h(s)]]);
  const came = new Map<number, Cell>(), closed = new Set<number>();
  let found = false;
  for (let guard = 0; open.size && guard < 6000; guard++) {
    let ck = -1, cur: Cell = s;
    for (const [k, c] of open) if (ck < 0 || fs.get(k)! < fs.get(ck)!) { ck = k; cur = c; }
    open.delete(ck);
    if (cur[0] === g[0] && cur[1] === g[1]) { found = true; break; }
    closed.add(ck);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      const n: Cell = [cur[0] + dx, cur[1] + dy], nk = key(n);
      if (!free(n) || closed.has(nk)) continue;
      if (dx && dy && (!free([cur[0] + dx, cur[1]]) || !free([cur[0], cur[1] + dy]))) continue; // no corner cutting
      const tg = gs.get(ck)! + (dx && dy ? 1.414 : 1);
      if (!gs.has(nk) || tg < gs.get(nk)!) { came.set(nk, cur); gs.set(nk, tg); fs.set(nk, tg + h(n)); open.set(nk, n); }
    }
  }
  if (!found) return [];

  const cells: Cell[] = [g];
  for (let k = key(g); came.has(k); ) { const p = came.get(k)!; cells.unshift(p); k = key(p); }
  const pts = cells.map(([x, y]): [number, number] => [x * C + C / 2, y * C + C / 2]);
  pts[pts.length - 1] = end;
  const out: [number, number][] = [];
  let ax = sx, ay = sy;
  for (let i = 0; i < pts.length; ) {
    let far = i;
    for (let j = pts.length - 1; j > i; j--) if (lineFree(ax, ay, pts[j][0], pts[j][1])) { far = j; break; }
    out.push([Math.round(pts[far][0] / 2) * 2, Math.round(pts[far][1] / 2) * 2]); // stay on the 2 px art grid
    [ax, ay] = pts[far];
    i = far + 1;
  }
  return out;
}
