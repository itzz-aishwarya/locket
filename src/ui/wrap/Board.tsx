// The Wrap It Up! board: the room (floor, hearts, walls) is painted once onto a canvas from the tile sheet; the gifts and
// the girl are sprites on top that slide from cell to cell. 1 art px = 1 screen px at scale 1 (the RPG sprite's scale);
// a cell is 44 px and you (your own avatar, 41 × 60) stand on yours with your head in the cell above.
import type { Ref } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { useProfile } from '../../state/profile';
import type { Look } from '../../avatar/catalog';
import type { Board as B, Dir, State } from '../../wrap/engine';

export const CELL = 44;
export const PAD = 12; // room above the top row for the girl's head
const K = '#3A2230';
import { isBoy } from '../theme';
const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;
// tiles.png (games/shove/gen_art.py): floor a, floor b, heart, wall top, wall with front, 4 gifts, the same 4 wrapped
const T = { floorA: 0, floorB: 1, heart: 2, wall: 3, wallFront: 4, gift: 5, wrapped: 9 };

// each world has its own colours: wrap_tiles.png (World 1 and the Daily gift), wrap_tiles_2.png … wrap_tiles_5.png
const sheetName = (world: number) => (isBoy() ? `wrap_tiles_boy_${world}.png` : world > 1 ? `wrap_tiles_${world}.png` : 'wrap_tiles.png');
const sheets = new Map<string, Promise<HTMLImageElement>>();
const tiles = (world: number) => {
  const key = sheetName(world);
  if (!sheets.has(key)) sheets.set(key, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = asset(key); }));
  return sheets.get(key)!;
};

export const boardSize = (b: B) => ({ w: b.w * CELL, h: b.h * CELL + PAD });

function paint(c: HTMLCanvasElement, b: B, img: HTMLImageElement) {
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, c.width, c.height);
  const at = (i: number) => [(i % b.w) * CELL, Math.floor(i / b.w) * CELL + PAD] as const;
  const tile = (t: number, i: number) => { const [x, y] = at(i); g.drawImage(img, t * CELL, 0, CELL, CELL, x, y, CELL, CELL); };
  for (const i of b.inside) {
    tile((i % b.w + Math.floor(i / b.w)) % 2 ? T.floorB : T.floorA, i);
    if (b.walls.has(i - b.w)) { const [x, y] = at(i); for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(90,58,87,${(50 - k * 12) / 255})`; g.fillRect(x, y + k, CELL, 1); } }
  }
  for (const i of b.spots) tile(T.heart, i);
  // only walls touching the room are drawn, so it reads as a little shop, not a block
  const shown = new Set([...b.walls].filter((i) => {
    const x = i % b.w, y = Math.floor(i / b.w);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < b.w && ny < b.h && b.inside.has(ny * b.w + nx)) return true;
    }
    return false;
  }));
  g.fillStyle = K;
  for (const i of shown) {
    const x = i % b.w, [px, py] = at(i);
    tile(shown.has(i + b.w) ? T.wall : T.wallFront, i);
    g.fillStyle = K;
    if (!shown.has(i - b.w)) g.fillRect(px, py, CELL, 1);
    if (x === 0 || !shown.has(i - 1)) g.fillRect(px, py, 1, CELL);
    if (x === b.w - 1 || !shown.has(i + 1)) g.fillRect(px + CELL - 1, py, 1, CELL);
  }
}

/** One avatar on the board: it slides from cell to cell and bobs while walking. */
function Walker({ at, facing, look, x, y, z }: { at: number; facing: Dir; look?: Look; x: number; y: number; z: number }) {
  const [walking, setWalking] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setWalking(true);
    const t = setTimeout(() => setWalking(false), 220); // stops a moment after the last step
    return () => clearTimeout(t);
  }, [at]);
  return (
    <span aria-hidden="true" class="wrap-slide" style={{ position: 'absolute', left: 0, top: 0, width: '41px', height: '60px', transform: `translate(${x + 2}px, ${y + CELL - 62}px)`, zIndex: z }}>
      <span class={walking ? 'wrap-walk' : ''} style={{ display: 'block', transform: facing === 'l' ? 'scaleX(-1)' : undefined }}>
        {look && <Avatar look={look} width={41} height={60} alive />}
      </span>
    </span>
  );
}

export type OnBoard = { at: number; facing: Dir; look?: Look };

/** The board at a given scale (thumbnails use a small one), in its world's colours. `players` replaces the single you
 *  (co-op puts two of you on it). */
export function Board({ board, state, scale = 1, world = 1, players, rootRef }: { board: B; state: State; scale?: number; world?: number; players?: OnBoard[]; rootRef?: Ref<HTMLDivElement> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const profile = useProfile();
  const { w, h } = boardSize(board);
  useEffect(() => { let on = true; void tiles(world).then((img) => on && canvas.current && paint(canvas.current, board, img)); return () => { on = false; }; }, [board, world]);
  const who = players ?? [{ at: state.me, facing: state.facing, look: profile?.look }];

  const pos = (i: number) => [(i % board.w) * CELL, Math.floor(i / board.w) * CELL + PAD];
  const row = (i: number) => Math.floor(i / board.w);
  return (
    <div ref={rootRef} style={{ position: 'relative', width: `${w * scale}px`, height: `${h * scale}px` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: `${w}px`, height: `${h}px`, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        <canvas ref={canvas} width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, width: `${w}px`, height: `${h}px`, imageRendering: 'pixelated' }} />
        {state.boxes.map((i, k) => {
          const [x, y] = pos(i), on = board.spots.has(i);
          return (
            <span key={k} aria-hidden="true" class="wrap-slide" style={{ position: 'absolute', left: 0, top: 0, width: `${CELL}px`, height: `${CELL}px`, transform: `translate(${x}px, ${y}px)`, zIndex: row(i) * 2 + 1 }}>
              <span style={{ display: 'block', width: `${CELL}px`, height: `${CELL}px`,
                background: `url(${asset(sheetName(world))}) ${-((on ? T.wrapped : T.gift) + (k % 4)) * CELL}px 0 / ${13 * CELL}px ${CELL}px no-repeat`, imageRendering: 'pixelated' }} />
            </span>
          );
        })}
        {who.map((p, k) => { const [x, y] = pos(p.at); return <Walker key={k} {...p} x={x} y={y} z={row(p.at) * 2 + 2} />; })}
      </div>
    </div>
  );
}
