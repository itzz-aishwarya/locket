// Pixel-perfect drawing for things that live in the garden world (chips, bubbles, sparkles).
// Everything is painted on canvases with fillRect, so it stays crisp on every phone.
import Phaser from 'phaser';

export const INK = '#5A3A57';
export const CREAM = '#FFFBF6';

import { GLYPHS } from '../lib/glyphs';

export function digitsWidth(text: string, z: number) {
  let w = 0;
  for (const ch of text) w += ((GLYPHS[ch]?.[0].length ?? 1) + 1) * z;
  return Math.max(0, w - z);
}
export function paintDigits(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, z: number, colour = INK) {
  ctx.fillStyle = colour;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (!g) { x += 2 * z; continue; }
    g.forEach((row, r) => [...row].forEach((c, col) => c === '#' && ctx.fillRect(x + col * z, y + r * z, z, z)));
    x += (g[0].length + 1) * z;
  }
}

/** Paints SVG-style rectangle paths ("M x y h w v h …z") at z px per art px. */
export function paintPath(ctx: CanvasRenderingContext2D, d: string, colour: string, ox: number, oy: number, z: number) {
  ctx.fillStyle = colour;
  for (const m of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)/g)) ctx.fillRect(ox + +m[1] * z, oy + +m[2] * z, +m[3] * z, +m[4] * z);
}
export const COIN_ICON: [string, string][] = [
  ['#C4873E', 'M2 0h3v1H2zM1 1h1v1H1zM5 1h1v1H5zM0 2h1v3H0zM6 2h1v3H6zM1 5h1v1H1zM5 5h1v1H5zM2 6h3v1H2z'],
  ['#FFDA87', 'M2 1h3v1H2zM1 2h5v3H1zM2 5h3v1H2z'],
  ['#FFFFFF', 'M3 2h1v1H3zM2 3h1v1H2z'],
];
const CLOCK = 'M1 0h3v1H1zM0 1h1v3H0zM4 1h1v3H4zM1 4h3v1H1zM2 1h1v2H2zM3 2h1v1H3z';
const PLUS_ONE = 'M1 1h1v3H1zM0 2h3v1H0zM5 0h1v5H5zM4 1h1v1H4zM4 4h3v1H4z';

/** A small pixel chip with a 2 px ink ring. Draws its content via `draw(ctx, x)` starting at x = 6. */
function chip(scene: Phaser.Scene, key: string, contentW: number, bg: string, draw: (ctx: CanvasRenderingContext2D) => void) {
  const w = contentW + 12 + 4, h = 18 + 4;
  const tex = (scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, w, h)) as Phaser.Textures.CanvasTexture;
  if (tex.width !== w) tex.setSize(w, h);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = INK;
  ctx.fillRect(2, 0, w - 4, h); // ring (notched corners)
  ctx.fillRect(0, 2, w, h - 4);
  ctx.fillStyle = bg;
  ctx.fillRect(2, 2, w - 4, h - 4);
  ctx.save();
  ctx.translate(2, 2);
  draw(ctx);
  ctx.restore();
  tex.refresh();
  return key;
}

/** Timer under a growing plot: clock + time left, or a green READY!; a pink +1 when the caring bonus is earned. */
export function timerChip(scene: Phaser.Scene, key: string, text: string, ready: boolean, bonus: boolean) {
  const label = ready ? 'READY!' : text;
  const iconW = ready ? 0 : 14, bonusW = bonus ? 20 : 0;
  return chip(scene, key, bonusW + iconW + digitsWidth(label, 2), ready ? '#D6F0C6' : CREAM, (ctx) => {
    let x = 6;
    if (bonus) {
      ctx.fillStyle = '#F7B9CB';
      ctx.fillRect(x - 2, 3, 18, 12);
      paintPath(ctx, PLUS_ONE, INK, x, 4, 2);
      x += bonusW;
    }
    if (!ready) { paintPath(ctx, CLOCK, INK, x, 4, 2); x += iconW; }
    paintDigits(ctx, label, x, 4, 2);
  });
}

/** Price under a locked plot's sign: coin + price. */
export function priceChip(scene: Phaser.Scene, key: string, price: number) {
  const text = String(price);
  return chip(scene, key, 18 + digitsWidth(text, 2), CREAM, (ctx) => {
    COIN_ICON.forEach(([c, d]) => paintPath(ctx, d, c, 6, 2, 2));
    paintDigits(ctx, text, 6 + 18, 4, 2);
  });
}

/** Small count badge, e.g. "×2" on a seed packet bubble. */
export function countChip(scene: Phaser.Scene, key: string, text: string) {
  return chip(scene, key, digitsWidth(text, 2), CREAM, (ctx) => paintDigits(ctx, text, 6, 4, 2));
}

/** Speech-bubble frame for a plant's request: cream box, 2 px ink ring, 4 px block shadow, little tail. */
export function bubbleTexture(scene: Phaser.Scene, w: number, h: number) {
  const key = `bubble-${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, w + 4, h + 14)!;
  const ctx = tex.getContext();
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w + 4, h + 8); // ring + 4 px block shadow
  ctx.fillStyle = CREAM;
  ctx.fillRect(2, 2, w, h);
  const tx = Math.floor((w + 4) / 2) - 4; // tail
  ctx.fillStyle = INK;
  ctx.fillRect(tx, h + 8, 8, 2);
  ctx.fillRect(tx + 2, h + 10, 4, 4);
  tex.refresh();
  return key;
}

/** Twinkle star for ripe plots (7×7 art px). */
export function starTexture(scene: Phaser.Scene) {
  const key = 'star';
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, 14, 14)!;
  const ctx = tex.getContext();
  paintPath(ctx, 'M3 0h1v2H3zM0 3h2v1H0zM5 3h2v1H5zM3 5h1v2H3z', '#FFFFFF', 0, 0, 2);
  paintPath(ctx, 'M2 2h3v3H2z', '#FFE38A', 0, 0, 2);
  paintPath(ctx, 'M3 3h1v1H3z', '#FFFFFF', 0, 0, 2);
  tex.refresh();
  return key;
}
