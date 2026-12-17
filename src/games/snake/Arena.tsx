// Snake Royale's board (decision 101): a meadow of 22-px cells in a wooden frame, with proper snakes — a round head
// with eyes and a flicking tongue, scaled bodies, a tapered tail — in each seat's colour, the player's face riding the
// head, and Sky Catch's blossoms and gold stars as the food. Swipe anywhere on it to steer.
import { useEffect, useRef } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { Face } from '../memory/bits';
import { BLOSSOM, GOLD_STAR, type Grid, PAL } from '../petals/sprites';
import { COLS, type Dir, ROWS, STEP, xy } from './engine';
import type { Frame } from './live';

export const CELL = 22, W = COLS * CELL, H = ROWS * CELL;
export const SEAT_COLOURS = [['#F7B9CB', '#E98AA8', '#FFE3EC'], ['#8FC8EE', '#5FA6D6', '#E6F5FF'], ['#9FDDB8', '#6FBF92', '#E4FFF0'], ['#FFD86A', '#E7B443', '#FFF6CF']];
const INK = '#5A3A57';

// ---------- the meadow, drawn once ----------
let meadow: HTMLCanvasElement | null = null;
function theMeadow(): HTMLCanvasElement {
  if (meadow) return meadow;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  g.fillStyle = '#A9D58F'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#A1CF86';
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2) g.fillRect(x * CELL, y * CELL, CELL, CELL);
  for (let i = 0; i < 90; i++) { // grass tufts
    const x = Math.floor(rnd() * (W - 6)), y = Math.floor(rnd() * (H - 6));
    g.fillStyle = i % 3 ? '#95C97B' : '#C6E6AE'; g.fillRect(x, y + 2, 2, 4); g.fillRect(x + 3, y, 2, 6); g.fillRect(x + 6, y + 3, 2, 3);
  }
  for (let i = 0; i < 18; i++) { // little flowers
    const x = Math.floor(rnd() * (W - 8)), y = Math.floor(rnd() * (H - 8)), p = ['#FFFFFF', '#F7B9CB', '#FFE6A1'][i % 3];
    g.fillStyle = p; g.fillRect(x + 2, y, 2, 2); g.fillRect(x, y + 2, 2, 2); g.fillRect(x + 4, y + 2, 2, 2); g.fillRect(x + 2, y + 4, 2, 2);
    g.fillStyle = '#FFD86A'; g.fillRect(x + 2, y + 2, 2, 2);
  }
  meadow = c; return c;
}
const spriteCache = new Map<string, HTMLCanvasElement>();
function sprite(name: string, grid: Grid, scale: number): HTMLCanvasElement {
  let c = spriteCache.get(name);
  if (c) return c;
  c = document.createElement('canvas'); c.width = grid[0].length * scale; c.height = grid.length * scale;
  const g = c.getContext('2d')!;
  grid.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = PAL[ch] ?? INK; g.fillRect(x * scale, y * scale, scale, scale); } }));
  spriteCache.set(name, c); return c;
}

/** A rounded cell block (corners nipped), inset by `in` px. */
function blob(g: CanvasRenderingContext2D, x: number, y: number, inset: number, colour: string) {
  const s = CELL - inset * 2, px = x * CELL + inset, py = y * CELL + inset;
  g.fillStyle = colour;
  g.fillRect(px + 2, py, s - 4, s); g.fillRect(px, py + 2, s, s - 4);
}
/** The bridge between two neighbouring cells, so a snake reads as one body. */
function bridge(g: CanvasRenderingContext2D, a: number, b: number, inset: number, colour: string) {
  const [ax, ay] = xy(a), [bx, by] = xy(b);
  if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) return;
  const x0 = Math.min(ax, bx) * CELL + CELL / 2, y0 = Math.min(ay, by) * CELL + CELL / 2;
  g.fillStyle = colour;
  if (ax === bx) g.fillRect(x0 - CELL / 2 + inset, y0, CELL - inset * 2, CELL); else g.fillRect(x0, y0 - CELL / 2 + inset, CELL, CELL - inset * 2);
}

export function drawFrame(g: CanvasRenderingContext2D, f: Frame | null, t: number) {
  g.drawImage(theMeadow(), 0, 0);
  if (!f) return;
  const petal = sprite('petal', BLOSSOM, 2), star = sprite('star', GOLD_STAR, 2);
  for (const fd of f.food) {
    const [x, y] = xy(fd.i), bob = Math.round(Math.sin(t / 260 + fd.i) * 1.5);
    g.fillStyle = 'rgba(90,58,87,.18)'; g.fillRect(x * CELL + 4, y * CELL + CELL - 4, CELL - 8, 3);
    const im = fd.gold ? star : petal;
    g.drawImage(im, x * CELL + Math.floor((CELL - im.width) / 2), y * CELL + Math.floor((CELL - im.height) / 2) + bob - 1);
  }
  const flick = Math.floor(t / 350) % 2 === 0;
  for (const s of f.snakes) {
    const [base, dark, light] = SEAT_COLOURS[s.seat % 4];
    g.globalAlpha = s.alive ? 1 : 0.28;
    const n = s.cells.length;
    // ink silhouette first, then the body over it, so the outline wraps the whole snake
    for (let k = 0; k < n; k++) { const [x, y] = xy(s.cells[k]); blob(g, x, y, k === n - 1 && n > 2 ? 4 : k === 0 ? 0 : 2, INK); if (k) bridge(g, s.cells[k - 1], s.cells[k], k === n - 1 ? 6 : 4, INK); }
    for (let k = n - 1; k >= 0; k--) {
      const [x, y] = xy(s.cells[k]);
      const tail = k === n - 1 && n > 2;
      const col = k === 0 ? dark : k % 2 ? dark : base;
      blob(g, x, y, tail ? 6 : k === 0 ? 2 : 4, col);
      if (k) bridge(g, s.cells[k - 1], s.cells[k], tail ? 8 : 6, k % 2 ? dark : base);
      if (k > 0 && !tail && k % 2 === 0) { g.fillStyle = light; g.fillRect(x * CELL + 6, y * CELL + 6, 4, 3); } // a scale shine
    }
    // the head: eyes looking the way it goes, a tongue flicking out
    const [hx, hy] = xy(s.cells[0]), [dx, dy] = STEP[s.dir];
    const cx = hx * CELL + CELL / 2, cy = hy * CELL + CELL / 2;
    const side = dx !== 0 ? [[0, -5], [0, 5]] : [[-5, 0], [5, 0]]; // the two eyes sit across the direction of travel
    for (const [ox, oy] of side) {
      const ex = cx + ox + dx * 3, ey = cy + oy + dy * 3;
      g.fillStyle = '#FFFFFF'; g.fillRect(ex - 3, ey - 3, 6, 6);
      g.fillStyle = INK; g.fillRect(ex - 1 + dx * 1, ey - 1 + dy * 1, 3, 3);
    }
    if (s.alive && flick) { g.fillStyle = '#F06C9B'; const tx = cx + dx * (CELL / 2), ty = cy + dy * (CELL / 2); g.fillRect(Math.min(tx, tx + dx * 5) - (dx ? 0 : 1), Math.min(ty, ty + dy * 5) - (dy ? 0 : 1), dx ? 5 : 2, dy ? 5 : 2); }
    if (!s.alive) { g.fillStyle = INK; g.fillRect(cx - 4, cy - 4, 8, 2); g.fillRect(cx - 1, cy - 7, 2, 8); } // out: a little cross on the head
    g.globalAlpha = 1;
  }
}

export function Arena({ frame, faces, onSteer }: { frame: Frame | null; faces: Map<string, Look | undefined>; onSteer: (d: Dir) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { const g = cv.current?.getContext('2d'); if (g) drawFrame(g, frame, performance.now()); }, [frame]);
  const onDown = (e: PointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; };
  const onMove = (e: PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    onSteer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');
    start.current = { x: e.clientX, y: e.clientY };
  };
  return (
    <div style={{ position: 'relative', width: `${W}px`, height: `${H}px`, border: '6px solid #C99A62', boxShadow: 'var(--ring-4), inset 0 0 0 3px #E3BE8E, 0 8px 0 0 var(--ink)', touchAction: 'none', userSelect: 'none' }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}>
      <canvas ref={cv} width={W} height={H} aria-label="The meadow: swipe to steer" style={{ display: 'block', width: `${W}px`, height: `${H}px`, imageRendering: 'pixelated' }} />
      {frame?.snakes.filter((s) => s.alive && !s.bot).map((s) => {
        const [x, y] = xy(s.cells[0]);
        return <span key={s.id} aria-hidden="true" style={{ position: 'absolute', left: `${x * CELL - 2}px`, top: `${y * CELL - 22}px`, pointerEvents: 'none', display: 'flex' }}><Face look={faces.get(s.id)} size={26} /></span>;
      })}
    </div>
  );
}

/** The d-pad under the arena, for thumbs that prefer buttons. */
export function Pad({ onSteer }: { onSteer: (d: Dir) => void }) {
  const btn = (d: Dir, label: string, x: number, y: number, glyph: string) => (
    <button type="button" aria-label={label} onPointerDown={(e) => { e.preventDefault(); onSteer(d); }}
      style={{ position: 'absolute', left: `${x}px`, top: `${y}px`, width: '44px', height: '44px', padding: 0, border: 0, borderRadius: 0, background: 'var(--cream)', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)', fontFamily: 'inherit', fontSize: '20px', fontWeight: 700, color: 'var(--ink)', touchAction: 'none' }}>{glyph}</button>
  );
  return (
    <div style={{ position: 'relative', width: '140px', height: '96px' }}>
      {btn('u', 'Up', 48, 0, '▲')}{btn('l', 'Left', 0, 48, '◀')}{btn('r', 'Right', 96, 48, '▶')}{btn('d', 'Down', 48, 48, '▼')}
    </div>
  );
}
