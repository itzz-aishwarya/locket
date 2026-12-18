// Draws a Bounce frame (decision 105) at art resolution: Star Dash's sky and tiles for the level's world, the original
// map's 12-px tiles shown as 16-px cells (×4/3), the still parts pre-rendered once per level, then hoops (back half),
// items, critters, the ball, and the hoops' front halves on top so you pass *through* them.
import { type Art, CELL } from '../dash/assets';
import { ballArt, crystalArt, deflateArt, doorFrame, doorPanel, drawSlope, gravityArt, hoopHalf, INK, jumpArt, lifeArt, popArt, pumpArt, rubberArt, rubberFill, slopeCorner, speedArt, spikerArt } from './art';
import type { World } from '../dash/assets';
import type { GameState } from './sim';

export const K = 16 / 12; // original px → art px
const C = 16;
const id = (raw: number) => raw & 63;
const wet = (raw: number) => (raw & 64) !== 0;
const tile = (g: CanvasRenderingContext2D, sheet: CanvasImageSource, [c, r]: [number, number], x: number, y: number) => g.drawImage(sheet, c * C, r * C, C, C, x, y, C, C);

export type Scene = { art: Art; world: World; still: HTMLCanvasElement; colour: string };

/** The level's still parts: water, ground (autotiled), rubber, thorns, slopes. */
export function prerender(tiles: number[][], art: Art): HTMLCanvasElement {
  const h = tiles.length, w = tiles[0].length;
  const c = document.createElement('canvas'); c.width = w * C; c.height = h * C;
  const g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 1 : tiles[y][x]);
  // ground, or the solid side of a slope facing this way (so ground meeting a slope has no edge drawn there)
  const SOLID_SIDES: Record<string, string> = { tl: 'tl', tr: 'tr', br: 'br', bl: 'bl' };
  const isG = (x: number, y: number, from?: 'up' | 'down' | 'left' | 'right') => {
    const k = id(at(x, y));
    if (k === 1 || k === 2) return true;
    if (k < 30 || k > 37 || !from) return false;
    const c = SOLID_SIDES[slopeCorner(k)];
    return from === 'up' ? c[0] === 'b' : from === 'down' ? c[0] === 't' : from === 'left' ? c[1] === 'r' : c[1] === 'l';
  };
  const thorn = document.createElement('canvas'); thorn.width = thorn.height = C;
  tile(thorn.getContext('2d')!, art.tiles, CELL.hazard, 0, 0);
  const turnedThorn = [0, 1, 2, 3].map((q) => { const t = document.createElement('canvas'); t.width = t.height = C; const tg = t.getContext('2d')!; tg.translate(8, 8); tg.rotate((q * Math.PI) / 2); tg.drawImage(thorn, -8, -8); return t; });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const raw = tiles[y][x], k = id(raw), px = x * C, py = y * C;
    if (wet(raw)) tile(g, art.tiles, wet(at(x, y - 1)) || id(at(x, y - 1)) === 1 ? CELL.liquid : CELL.liquidTop(0), px, py);
    if (k === 1) {
      const idx = (isG(x, y - 1, 'up') ? 0 : 1) | (isG(x + 1, y, 'right') ? 0 : 2) | (isG(x, y + 1, 'down') ? 0 : 4) | (isG(x - 1, y, 'left') ? 0 : 8);
      let cell = CELL.ground(idx);
      if (idx === 0) {
        const diag = [[-1, -1], [1, -1], [-1, 1], [1, 1]].findIndex(([dx, dy]) => !isG(x + dx, y + dy));
        if (diag >= 0) cell = CELL.inner(diag);
        else if ((x * 7 + y * 3) % 11 === 0) cell = CELL.alt((x + y) % 2);
      }
      tile(g, art.tiles, cell, px, py);
    } else if (k === 2) g.drawImage(rubberArt(), px, py);
    else if (k >= 3 && k <= 6) g.drawImage(turnedThorn[k - 3], px, py); // up, right, down, left
    else if (k >= 30 && k <= 37) {
      const corner = slopeCorner(k);
      if (k >= 34) drawSlope(g, px, py, corner, rubberFill);
      else drawSlope(g, px, py, corner,
        (sg) => sg.drawImage(art.tiles, CELL.ground(0)[0] * C, CELL.ground(0)[1] * C, C, C, 0, 0, C, C),
        (sg, i, yy) => sg.drawImage(art.tiles, CELL.ground(1)[0] * C + i, CELL.ground(1)[1] * C, 1, 4, px + i, py + yy, 1, 4)); // the grassy top along the slope
    }
  }
  return c;
}

/** Interpolated positions between two ticks, so a 25 Hz game moves smoothly at 60. */
export type Tween = { bx: number; by: number; hz: { x: number; y: number }[] };

export function draw(g: CanvasRenderingContext2D, s: GameState, sc: Scene, vw: number, vh: number, cam: { x: number; y: number }, tw: Tween, clock: number) {
  const { art, still, world } = sc;
  g.imageSmoothingEnabled = false;
  // sky: three parallax layers (422 × 195 each, seamless sideways), pinned to the bottom of tall views
  g.fillStyle = '#C7E3F7'; g.fillRect(0, 0, vw, vh);
  const by = vh - 195;
  if (by > 0) { g.drawImage(art.bg, 0, 0, 422, 1, 0, 0, vw, by); }
  [0.1, 0.3, 0.6].forEach((sp, i) => {
    const off = -(Math.floor(cam.x * sp) % 422);
    for (let x = off; x < vw; x += 422) g.drawImage(art.bg, 0, i * 195, 422, 195, x, by, 422, 195);
  });
  const ox = -Math.round(cam.x), oy = -Math.round(cam.y);
  g.drawImage(still, ox, oy);
  // outside the level (a short level in a tall view): solid ground
  const H = s.level.height * C;
  if (oy + H < vh) { g.fillStyle = INK; g.fillRect(0, oy + H, vw, vh - oy - H); }

  const t0 = Math.max(0, Math.floor(cam.x / C) - 1), t1 = Math.min(s.level.width - 1, Math.ceil((cam.x + vw) / C) + 1);
  const r0 = Math.max(0, Math.floor(cam.y / C) - 1), r1 = Math.min(s.level.height - 1, Math.ceil((cam.y + vh) / C) + 1);
  const fronts: [HTMLCanvasElement, number, number][] = [];
  const bob = Math.round(Math.sin(clock * 3) * 1);
  for (let ty = r0; ty <= r1; ty++) for (let tx = t0; tx <= t1; tx++) {
    const raw = s.tiles[ty][tx], k = id(raw), x = tx * C + ox, y = ty * C + oy;
    if (k === 13 || k === 17 || k === 21 || k === 25) { // vertical hoops (this is the top cell)
      const big = k >= 21, done = k === 17 || k === 25;
      g.drawImage(hoopHalf(true, big, done, false), x, y);
      fronts.push([hoopHalf(true, big, done, true), x, y]);
    } else if (k === 15 || k === 19 || k === 23 || k === 27) { // horizontal hoops (the left cell)
      const big = k >= 23, done = k === 19 || k === 27;
      g.drawImage(hoopHalf(false, big, done, false), x, y);
      fronts.push([hoopHalf(false, big, done, true), x, y]);
    } else if (k === 7 || k === 8) g.drawImage(crystalArt(k === 8), x + 3, y + 3 + (k === 8 ? bob : 0));
    else if (k === 29) g.drawImage(lifeArt(), x + 3, y + 4 + bob);
    else if (k === 38) g.drawImage(speedArt(), x + 1, y + 1);
    else if (k >= 39 && k <= 42) g.drawImage(deflateArt(k - 39), x + 1, y + 1);
    else if (k >= 43 && k <= 46) g.drawImage(pumpArt(k - 43), x + 1, y + 1);
    else if (k >= 47 && k <= 50) g.drawImage(gravityArt(k - 47), x + 1, y + 1);
    else if (k >= 51 && k <= 54) g.drawImage(jumpArt(k - 51), x + 1, y + 1);
  }
  // the exit door: its panel slides up as it opens
  const ex = s.level.exit.x * C + ox, ey = s.level.exit.y * C + oy;
  if (ex > -40 && ex < vw + 8 && ey > -40 && ey < vh + 8) {
    g.drawImage(doorFrame(world), ex, ey);
    const lift = Math.round((s.exitFrame / 24) * 25);
    g.save(); g.beginPath(); g.rect(ex + 6, ey + 7, 20, 25); g.clip();
    g.drawImage(doorPanel(world), ex + 6, ey + 7 - lift);
    g.restore();
    if (s.exitFrame >= 24 && Math.floor(clock * 3) % 2) { g.fillStyle = '#FFFFFF'; g.fillRect(ex + 15, ey + 2, 2, 2); }
  }
  // the spiked critters
  s.hazards.forEach((h, i) => {
    const p = tw.hz[i] ?? { x: h.min.x * 12 + h.offset.x, y: h.min.y * 12 + h.offset.y };
    g.drawImage(spikerArt(Math.floor(clock * 4) % 2), Math.round(p.x * K) + ox, Math.round(p.y * K) + oy);
  });
  // the ball
  const b = s.ball;
  if (b.phase === 2) {
    const f = Math.min(2, Math.floor((7 - b.popTicks) / 2.5));
    g.drawImage(popArt(f), Math.round(tw.bx * K) + ox - 12, Math.round(tw.by * K) + oy - 12);
  } else if (b.phase === 0) {
    const d = b.ballSize === 16 ? 21 : 16;
    const look = b.vx > 8 ? 1 : b.vx < -8 ? -1 : 0, blink = clock % 3.1 < 0.12;
    // squash on landing, stretch when flying fast up or down (decision 107: it should feel bouncy)
    const sq = b.squash > 0 ? b.squash / 4 : 0, fast = Math.min(1, Math.max(0, (Math.abs(b.vy) - 30) / 90));
    const w = Math.round(d * (1 + 0.3 * sq - 0.12 * fast)), h = Math.round(d * (1 - 0.28 * sq + 0.16 * fast));
    const cx = tw.bx * K, bottom = tw.by * K + d / 2;
    g.drawImage(ballArt(d, sc.colour, look, blink), Math.round(cx - w / 2) + ox, Math.round(bottom - h) + oy, w, h);
    if (sq > 0.5) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (const s2 of [-1, 1]) { g.fillRect(Math.round(cx + s2 * (w / 2 + 2 + (1 - sq) * 6)) + ox, Math.round(bottom - 3) + oy, 2, 2); g.fillRect(Math.round(cx + s2 * (w / 2 + 5 + (1 - sq) * 8)) + ox, Math.round(bottom - 5) + oy, 1, 1); } }
  }
  for (const [im, x, y] of fronts) g.drawImage(im, x, y);
  // a little water over the ball when it's under, so it reads as submerged
  if (b.phase === 0) {
    const tx = Math.trunc(b.x / 12), ty = Math.trunc(b.y / 12);
    if (s.tiles[ty]?.[tx] !== undefined && wet(s.tiles[ty][tx])) {
      const d = b.ballSize === 16 ? 21 : 16;
      g.globalAlpha = 0.25; g.fillStyle = '#7FB4E8'; g.fillRect(Math.round(tw.bx * K - d / 2) + ox, Math.round(tw.by * K - d / 2) + oy, d, d); g.globalAlpha = 1;
    }
  }
}

/** The camera: centred on the ball (a little ahead), clamped to the level; short levels sit at the bottom. */
export function follow(cam: { x: number; y: number }, s: GameState, tw: Tween, vw: number, vh: number, snap: boolean) {
  const W = s.level.width * C, H = s.level.height * C;
  const tx = W <= vw ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, tw.bx * K - vw * 0.42 - (s.ball.vx > 0 ? 0 : 0)));
  const ty = H <= vh ? H - vh : Math.max(0, Math.min(H - vh, tw.by * K - vh * 0.55));
  if (snap) { cam.x = tx; cam.y = ty; return; }
  cam.x += (tx - cam.x) * 0.18; cam.y += (ty - cam.y) * 0.14;
}
