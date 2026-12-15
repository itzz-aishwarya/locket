// Doodle Guess's canvas: a 64 × 48 pixel board drawn at a crisp scale. The drawer paints with a finger (cells along the
// drag), the others watch the strokes arrive. Colours are the app's palette plus white for rubbing out.
import { useEffect, useRef } from 'preact/hooks';
import { CANVAS_H, CANVAS_W, type Stroke } from './live';

export const COLOURS = ['#5A3A57', '#F06C9B', '#FFD86A', '#8ED07A', '#8FC8EE', '#C9A3EC', '#F2917E', '#A07862', '#FFFFFF'];
const PAPER = '#FFFBF6';

/** The board's cells (0 = paper, else 1 + colour index). */
export type Cells = Uint8Array;
export const newCells = (): Cells => new Uint8Array(CANVAS_W * CANVAS_H);
export function applyStroke(cells: Cells, s: Stroke) { for (const i of s.cells) if (i >= 0 && i < cells.length) cells[i] = s.c + 1; }

/** The cells a brush of `size` covers at (x, y). */
export function brush(x: number, y: number, size: number): number[] {
  const out: number[] = [];
  const r = size - 1;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const cx = x + dx, cy = y + dy;
    if (cx >= 0 && cx < CANVAS_W && cy >= 0 && cy < CANVAS_H && (size < 3 || dx * dx + dy * dy <= r * r + 1)) out.push(cy * CANVAS_W + cx);
  }
  return out;
}
/** Cells along a line, so a fast finger leaves no gaps. */
export function line(x0: number, y0: number, x1: number, y1: number, size: number): number[] {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), out = new Set<number>();
  for (let k = 0; k <= n; k++) for (const i of brush(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), size)) out.add(i);
  return [...out];
}

export function paint(g: CanvasRenderingContext2D, cells: Cells, scale: number) {
  g.fillStyle = PAPER; g.fillRect(0, 0, CANVAS_W * scale, CANVAS_H * scale);
  for (let i = 0; i < cells.length; i++) {
    const v = cells[i];
    if (!v) continue;
    g.fillStyle = COLOURS[v - 1];
    g.fillRect((i % CANVAS_W) * scale, Math.floor(i / CANVAS_W) * scale, scale, scale);
  }
}

/** The board. With `onDraw` the finger paints (and the stroke is handed up to send); without, it only shows. */
export function Canvas({ cells, version, scale, colour, size, onDraw, onDrawEnd }: {
  cells: Cells; version: number; scale: number; colour: number; size: number; onDraw?: (s: Stroke) => void; onDrawEnd?: () => void;
}) {
  const cv = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { const g = cv.current?.getContext('2d'); if (g) paint(g, cells, scale); }, [version, scale]);
  const at = (e: PointerEvent) => {
    const r = cv.current!.getBoundingClientRect();
    return { x: Math.floor(((e.clientX - r.left) / r.width) * CANVAS_W), y: Math.floor(((e.clientY - r.top) / r.height) * CANVAS_H) };
  };
  const dab = (e: PointerEvent) => {
    if (!onDraw) return;
    const p = at(e), from = last.current ?? p;
    const s: Stroke = { cells: line(from.x, from.y, p.x, p.y, size), c: colour };
    applyStroke(cells, s);
    const g = cv.current?.getContext('2d');
    if (g) { g.fillStyle = COLOURS[colour]; for (const i of s.cells) g.fillRect((i % CANVAS_W) * scale, Math.floor(i / CANVAS_W) * scale, scale, scale); }
    onDraw(s);
    last.current = p;
  };
  return (
    <canvas ref={cv} width={CANVAS_W * scale} height={CANVAS_H * scale} aria-label="The doodle"
      style={{ display: 'block', width: `${CANVAS_W * scale}px`, height: `${CANVAS_H * scale}px`, imageRendering: 'pixelated', touchAction: 'none', boxShadow: 'var(--ring-4)', background: PAPER, cursor: onDraw ? 'crosshair' : 'default' }}
      onPointerDown={(e) => { if (!onDraw) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); last.current = null; dab(e); }}
      onPointerMove={(e) => { if (onDraw && last.current) dab(e); }}
      onPointerUp={() => { last.current = null; onDrawEnd?.(); }} onPointerCancel={() => { last.current = null; onDrawEnd?.(); }} />
  );
}
