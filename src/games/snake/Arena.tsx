// Snake Royale's board: a canvas of 16-px cells (a cream meadow with a faint grid), each snake in its seat's colour with
// the player's face riding on its head, petals and gold stars to eat. Swipe anywhere on it to steer.
import { useEffect, useRef } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { Face } from '../memory/bits';
import { COLS, type Dir, ROWS, xy } from './engine';
import type { Frame } from './live';

export const CELL = 16, W = COLS * CELL, H = ROWS * CELL;
export const SEAT_COLOURS = [['#F7B9CB', '#E98AA8', '#FFE3EC'], ['#8FC8EE', '#5FA6D6', '#E6F5FF'], ['#9FDDB8', '#6FBF92', '#E4FFF0'], ['#FFD86A', '#E7B443', '#FFF6CF']];
const INK = '#5A3A57';

export function drawFrame(g: CanvasRenderingContext2D, f: Frame | null, t: number) {
  g.fillStyle = '#F4F7EA'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#E9EFDA';
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2) g.fillRect(x * CELL, y * CELL, CELL, CELL);
  if (!f) return;
  for (const fd of f.food) {
    const [x, y] = xy(fd.i), px = x * CELL, py = y * CELL, bob = Math.round(Math.sin(t / 300 + fd.i) * 1);
    if (fd.gold) { // a little star
      g.fillStyle = '#E7B443'; g.fillRect(px + 7, py + 2 + bob, 2, 12); g.fillRect(px + 2, py + 7 + bob, 12, 2);
      g.fillStyle = '#FFD86A'; g.fillRect(px + 6, py + 5 + bob, 4, 6); g.fillRect(px + 4, py + 6 + bob, 8, 4);
      g.fillStyle = '#FFFFFF'; g.fillRect(px + 6, py + 6 + bob, 2, 2);
    } else { // a petal
      g.fillStyle = '#E98AA8'; g.fillRect(px + 5, py + 4 + bob, 6, 8);
      g.fillStyle = '#F7B9CB'; g.fillRect(px + 6, py + 5 + bob, 4, 6);
      g.fillStyle = '#FFE3EC'; g.fillRect(px + 6, py + 5 + bob, 2, 2);
    }
  }
  for (const s of f.snakes) {
    const [base, dark, light] = SEAT_COLOURS[s.seat % 4];
    g.globalAlpha = s.alive ? 1 : 0.3;
    s.cells.forEach((c, k) => {
      const [x, y] = xy(c), px = x * CELL, py = y * CELL;
      g.fillStyle = INK; g.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
      g.fillStyle = k === 0 ? dark : base; g.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
      if (k > 0 && k % 2 === 0) { g.fillStyle = light; g.fillRect(px + 5, py + 5, 3, 3); }
    });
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
    <div style={{ position: 'relative', width: `${W}px`, height: `${H}px`, boxShadow: 'var(--ring-4)', touchAction: 'none', userSelect: 'none' }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}>
      <canvas ref={cv} width={W} height={H} aria-label="The arena: swipe to steer" style={{ display: 'block', width: `${W}px`, height: `${H}px`, imageRendering: 'pixelated' }} />
      {frame?.snakes.filter((s) => s.alive && !s.bot).map((s) => {
        const [x, y] = xy(s.cells[0]);
        return <span key={s.id} aria-hidden="true" style={{ position: 'absolute', left: `${x * CELL - 4}px`, top: `${y * CELL - 6}px`, pointerEvents: 'none', display: 'flex' }}><Face look={faces.get(s.id)} size={24} /></span>;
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
