// Sweet Rally's art at run time: the sprite sheets loaded once, cut into one canvas per sprite, karts composed with each
// racer's driver (under layer → driver → over layer), and sprites shrunk for distance. Shrinking keeps the pixel look of the
// mockups: each new pixel takes the most common colour of the pixels it covers and the silhouette gets a fresh 1 px ink
// outline. Shrunk copies are cached per sprite in 1/32 steps, so drawing a frame allocates nothing.
import type { Look } from '../../avatar/catalog';
import { BASE, FRAMES, ITEM_RECTS, type ItemSprite, KARTS, type KartId, KH, KW, SKH, SKW, type TrackId, trackSkin } from './data';
import { isBoy } from '../../ui/theme';
import { canvas, driverSprites } from './driver';

export type Img = HTMLCanvasElement;
const loaded = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(name: string): Promise<HTMLImageElement> {
  let p = loaded.get(name);
  if (!p) {
    p = new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => { loaded.delete(name); rej(new Error(`couldn't load ${name}`)); };
      im.src = BASE + name;
    });
    loaded.set(name, p);
  }
  return p;
}

export function cut(im: CanvasImageSource, x: number, y: number, w: number, h: number): Img {
  const c = canvas(w, h);
  c.getContext('2d')!.drawImage(im, x, y, w, h, 0, 0, w, h);
  return c;
}

// ---------- shrinking ----------
const K_RGBA = [0x3a, 0x22, 0x30];
const pixels = new WeakMap<Img, Uint8ClampedArray>();
const shrunk = new WeakMap<Img, (Img | null)[]>();
export const STEPS = 32;

function shrink(src: Img, s: number): Img | null {
  let d = pixels.get(src);
  if (!d) { d = src.getContext('2d')!.getImageData(0, 0, src.width, src.height).data; pixels.set(src, d); }
  const sw = src.width, sh = src.height, w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s));
  if (h < 2 && w < 2) return null;
  const out = canvas(w, h), ctx = out.getContext('2d')!, img = ctx.createImageData(w, h), o = img.data;
  const counts = new Map<number, number>();
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y / s), y1 = Math.min(sh, Math.max(y0 + 1, Math.floor((y + 1) / s)));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x / s), x1 = Math.min(sw, Math.max(x0 + 1, Math.floor((x + 1) / s)));
      let total = 0, opaque = 0;
      counts.clear();
      let anyBody = false;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        total++;
        const k = (j * sw + i) * 4;
        if (d[k + 3] <= 40) continue;
        opaque++;
        const ink = d[k] === K_RGBA[0] && d[k + 1] === K_RGBA[1] && d[k + 2] === K_RGBA[2];
        if (!ink) anyBody = true;
      }
      if (opaque * 2 < total || opaque === 0) continue;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        const k = (j * sw + i) * 4;
        if (d[k + 3] <= 40) continue;
        const ink = d[k] === K_RGBA[0] && d[k + 1] === K_RGBA[1] && d[k + 2] === K_RGBA[2];
        if (anyBody && ink) continue;
        const key = ((d[k] << 16) | (d[k + 1] << 8) | d[k + 2]) * 256 + d[k + 3];
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      let best = 0, bn = -1;
      counts.forEach((n, key) => { if (n > bn) { bn = n; best = key; } });
      const q = (y * w + x) * 4, rgb = Math.floor(best / 256);
      o[q] = (rgb >> 16) & 255; o[q + 1] = (rgb >> 8) & 255; o[q + 2] = rgb & 255; o[q + 3] = best % 256;
    }
  }
  // a fresh outline round the silhouette
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && o[(y * w + x) * 4 + 3] > 0;
  const edge: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y)) continue;
    if (!on(x + 1, y) || !on(x - 1, y) || !on(x, y + 1) || !on(x, y - 1)) edge.push(y * w + x);
  }
  for (const i of edge) if (o[i * 4 + 3] === 255) { o[i * 4] = K_RGBA[0]; o[i * 4 + 1] = K_RGBA[1]; o[i * 4 + 2] = K_RGBA[2]; }
  ctx.putImageData(img, 0, 0);
  return out;
}

/** The sprite at scale s < 1 (quantised), from the cache; null when too small to draw. */
export function scaled(src: Img, s: number): Img | null {
  const q = Math.max(1, Math.min(STEPS - 1, Math.round(s * STEPS)));
  let arr = shrunk.get(src);
  if (!arr) { arr = new Array(STEPS).fill(undefined); shrunk.set(src, arr); }
  let c = arr[q];
  if (c === undefined) { c = shrink(src, q / STEPS); arr[q] = c; }
  return c;
}
/** Shrinks every step ahead of time (so the first lap doesn't stutter). */
export function prewarm(src: Img, from = 1) { for (let q = from; q < STEPS; q++) scaled(src, q / STEPS); }

/**
 * Draws a sprite anchored at its bottom centre, scaled by s, hiding the rows at or below clipY (road nearer the camera
 * that rises in front of it). Art px.
 */
export function drawSprite(g: CanvasRenderingContext2D, src: Img, cx: number, bottom: number, s: number, clipY = 1e9) {
  if (s <= 0) return;
  if (s < 0.985) {
    const im = scaled(src, s);
    if (!im) return;
    const x = Math.round(cx - im.width / 2), y = Math.round(bottom - im.height);
    const vis = Math.min(im.height, Math.floor(clipY) - y);
    if (vis <= 0) return;
    g.drawImage(im, 0, 0, im.width, vis, x, y, im.width, vis);
  } else {
    const w = Math.round(src.width * s), h = Math.round(src.height * s);
    const x = Math.round(cx - w / 2), y = Math.round(bottom - h);
    const vis = Math.min(h, Math.floor(clipY) - y);
    if (vis <= 0) return;
    const sh = Math.max(1, Math.round((vis / h) * src.height));
    g.drawImage(src, 0, 0, src.width, sh, x, y, w, Math.round((sh / src.height) * h));
  }
}

// ---------- the sheets ----------
export type ItemArt = Record<ItemSprite, Img>;
const itemArts = new Map<string, Promise<ItemArt>>();
/** The item sheet in this phone's theme (the boy one has the same layout with crates, bolts and oil). */
export function loadItems(): Promise<ItemArt> {
  const key = isBoy() ? 'rally_items_boy.png' : 'rally_items.png';
  let itemArt = itemArts.get(key) ?? null;
  if (!itemArt) {
    itemArt = loadImage(key).then((im) => {
      const out = {} as ItemArt;
      for (const [k, [x, y, w, h]] of Object.entries(ITEM_RECTS)) out[k as ItemSprite] = cut(im, x, y, w, h);
      return out;
    });
    itemArts.set(key, itemArt);
    itemArt.catch(() => itemArts.delete(key));
  }
  return itemArt;
}

export type TrackArt = { sky: HTMLImageElement; props: Record<string, Img> };
const trackArt = new Map<string, Promise<TrackArt>>();
/** The track's sky and roadside in this phone's theme. */
export function loadTrack(t: TrackId): Promise<TrackArt> {
  const suffix = isBoy() ? '_boy' : '', key = t + suffix;
  let p = trackArt.get(key);
  if (!p) {
    p = Promise.all([loadImage(`rally_sky_${t}${suffix}.png`), loadImage(`rally_props_${t}${suffix}.png`)]).then(([sky, sheet]) => {
      const props: Record<string, Img> = {};
      for (const [k, { rect: [x, y, w, h] }] of Object.entries(trackSkin(t).props)) props[k] = cut(sheet, x, y, w, h);
      return { sky, props };
    });
    p.catch(() => trackArt.delete(key));
    trackArt.set(key, p);
  }
  return p;
}

export const loadKartSheet = () => loadImage('rally_karts.png');

/** Room above the kart cell for hair that pokes out of it. */
export const TOPM = 6;
export type KartArt = { big: Img[]; small: Img[] }; // big: FRAMES order, (64 × 54); small: straight/left/right (32 × 27)
/** One racer's kart with their driver, every frame. */
export function kartArt(sheet: HTMLImageElement, kart: KartId, look: Look): KartArt {
  const info = KARTS[kart], drv = driverSprites(look);
  const big = FRAMES.map((_, i) => {
    const c = canvas(KW, KH + TOPM), g = c.getContext('2d')!;
    g.drawImage(sheet, i * KW, info.under, KW, KH, 0, TOPM, KW, KH);
    g.drawImage(drv.big, info.anchor[i][0], info.anchor[i][1] + TOPM);
    g.drawImage(sheet, i * KW, info.over, KW, KH, 0, TOPM, KW, KH);
    return c;
  });
  const sm = TOPM >> 1;
  const small = [0, 1, 2].map((i) => {
    const c = canvas(SKW, SKH + sm), g = c.getContext('2d')!;
    g.drawImage(sheet, i * SKW, info.sUnder, SKW, SKH, 0, sm, SKW, SKH);
    g.drawImage(drv.small, info.sAnchor[i][0], info.sAnchor[i][1] + sm);
    g.drawImage(sheet, i * SKW, info.sOver, SKW, SKH, 0, sm, SKW, SKH);
    return c;
  });
  return { big, small };
}

/** A kart with its driver as a data URL (for menus), cached per kart + look. */
const kartUrls = new Map<string, string>();
export async function kartPicture(kart: KartId, look: Look, frame = 0): Promise<string> {
  const key = `${kart}|${frame}|${JSON.stringify(look)}`;
  const hit = kartUrls.get(key);
  if (hit) return hit;
  const sheet = await loadKartSheet();
  const url = kartArt(sheet, kart, look).big[frame].toDataURL();
  kartUrls.set(key, url);
  return url;
}
