// The driver: a racer's own avatar seen from behind (ported from back_of_head in games/rally/gen_rally_art.py). The hair's
// silhouette is kept (pigtails, buns, crowns), the face is filled with hair, a parting and a soft shine are added, and the
// shoulders take the outfit colour. 34 × 30 art px, on the avatar's own grid; small karts use it at half size.
import { type Look, SLOTS } from '../../avatar/catalog';
import { compose } from '../../avatar/compose';

export const DRIVER_W = 34, DRIVER_H = 30;
const INK_RGB = 0x5a3a57, K_RGB = 0x3a2230, PINK_RGB = 0xf7b9cb;

export const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w); c.height = Math.max(1, h);
  return c;
};
const hexRgb = (h: string) => parseInt(h.slice(1, 7), 16);
const mixRgb = (a: number, b: number, t: number) => {
  let out = 0;
  for (const sh of [16, 8, 0]) { const x = (a >> sh) & 255, y = (b >> sh) & 255; out |= Math.round(x + (y - x) * t) << sh; }
  return out;
};

/** The composed avatar (34 × 50) as RGB per pixel, -1 where empty. */
export function avatarGrid(look: Look): Int32Array {
  const av = compose(look), g = new Int32Array(34 * 50).fill(-1);
  for (const k of SLOTS) {
    const d = av.d[k];
    if (!d) continue;
    const col = hexRgb(av.c[k]);
    for (const m of d.matchAll(/M(-?\d+) (-?\d+)h(\d+)/g)) {
      const y = +m[2];
      if (y < 0 || y >= 50) continue;
      for (let x = +m[1]; x < +m[1] + +m[3]; x++) if (x >= 0 && x < 34) g[y * 34 + x] = col;
    }
  }
  return g;
}

const mode = (counts: Map<number, number>) => { let best = -1, n = -1; counts.forEach((v, k) => { if (v > n) { n = v; best = k; } }); return best; };

/** The back of the head as RGB per pixel (34 × 30), -1 where empty. */
export function backOfHead(look: Look): Int32Array {
  const av = avatarGrid(look), W = DRIVER_W, H = DRIVER_H;
  const p = (x: number, y: number) => av[y * 34 + x];
  const count = new Map<number, number>();
  for (let y = 2; y < 8; y++) for (let x = 4; x < 30; x++) { const c = p(x, y); if (c >= 0) count.set(c, (count.get(c) ?? 0) + 1); }
  const hair = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).filter((c) => c !== INK_RGB && c !== K_RGB);
  const base = hair[0] ?? 0x8a5a44;
  const keep = new Set([...hair.slice(0, 4), INK_RGB, K_RGB]);
  const cheek = new Map<number, number>();
  for (let y = 17; y < 22; y++) for (let x = 11; x < 23; x++) { const c = p(x, y); cheek.set(c, (cheek.get(c) ?? 0) + 1); }
  const skin = mode(cheek);
  const outfit = new Map<number, number>();
  for (let y = 26; y < 30; y++) for (let x = 8; x < 26; x++) { const c = p(x, y + 4); if (c >= 0 && c !== skin && c !== INK_RGB) outfit.set(c, (outfit.get(c) ?? 0) + 1); }
  const ofc = outfit.size ? mode(outfit) : PINK_RGB;
  const opaque = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H && p(x, y) >= 0;
  const q = new Int32Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = p(x, y);
    if (c < 0) continue;
    const rim = !opaque(x + 1, y) || !opaque(x - 1, y) || !opaque(x, y + 1) || !opaque(x, y - 1);
    let o: number;
    if (c === INK_RGB || c === K_RGB) o = rim ? c : y < 25 ? base : ofc;
    else if (y < 25) { const face = x >= 9 && x <= 25 && y >= 8; o = keep.has(c) || (!face && c !== skin) ? c : base; }
    else o = keep.has(c) ? base : ofc;
    q[y * W + x] = o;
  }
  // a shine on the crown (light from the top left) and a few strands
  const dark = mixRgb(base, INK_RGB, 0.25), lite = mixRgb(base, 0xffffff, 0.5);
  const top = (x: number) => { for (let y = 0; y < H; y++) { const c = q[y * W + x]; if (c >= 0 && c !== INK_RGB) return y; } return 99; };
  for (let x = 10; x <= 16; x++) {
    const y = top(x) + 2 + (x === 10 || x === 16 ? 1 : 0);
    if (y < 25 && q[y * W + x] === base) q[y * W + x] = lite;
  }
  for (const [x, y0] of [[12, 15], [16, 13], [20, 14], [23, 16]]) for (let y = y0; y < Math.min(y0 + 6, 25); y++) if (q[y * W + x] === base) q[y * W + x] = dark;
  return q;
}

/** Paints an RGB grid (-1 = empty) onto a new canvas. */
export function gridCanvas(g: Int32Array, w: number, h: number) {
  const c = canvas(w, h), ctx = c.getContext('2d')!, img = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = g[i];
    if (v < 0) continue;
    img.data[i * 4] = (v >> 16) & 255; img.data[i * 4 + 1] = (v >> 8) & 255; img.data[i * 4 + 2] = v & 255; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Half size, keeping crisp colours (the most common opaque colour of each 2 × 2 block, if at least two are opaque). */
export function halfGrid(g: Int32Array, w: number, h: number) {
  const W = w >> 1, H = h >> 1, out = new Int32Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cs = [g[(y * 2) * w + x * 2], g[(y * 2) * w + x * 2 + 1], g[(y * 2 + 1) * w + x * 2], g[(y * 2 + 1) * w + x * 2 + 1]].filter((c) => c >= 0);
    if (cs.length < 2) continue;
    let best = cs[0], bn = 0;
    for (const c of cs) { const n = cs.filter((d) => d === c).length; if (n > bn) { bn = n; best = c; } }
    out[y * W + x] = best;
  }
  return out;
}

/** The driver sprites for a look: big (34 × 30) and small (17 × 15). */
export function driverSprites(look: Look) {
  const g = backOfHead(look);
  return { big: gridCanvas(g, DRIVER_W, DRIVER_H), small: gridCanvas(halfGrid(g, DRIVER_W, DRIVER_H), DRIVER_W >> 1, DRIVER_H >> 1) };
}
