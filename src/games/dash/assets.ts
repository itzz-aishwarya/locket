// Petal Dash art (games/dash/*.py → public/assets/dash_*): sprite frames, tile cells and the image loader.
// 1 art px = 1 game px; the game renders at art resolution and the canvas is scaled up crisp.
export type World = 'candy' | 'berry' | 'tea' | 'moon';
export const WORLDS: World[] = ['candy', 'berry', 'tea', 'moon'];
export const WORLD_NAMES: Record<World, string> = { candy: 'Candy Clouds', berry: 'Strawberry Fields', tea: 'Teacup Town', moon: 'Moonlit Garden' };
/** Letterbox / top-of-sky colour per world (the sky layer's top band). */
export const SKY: Record<World, string> = { candy: '#F4C2D8', berry: '#A9D6F2', tea: '#F8D2CC', moon: '#2E2C63' };

/** Sprite frames in dash_sprites.png (dash_sprites.json): frames sit side by side from (x, y), each w × h. */
export const SPR = {
  boss_big: { x: 0, y: 0, w: 80, h: 67, n: 3 },
  goal: { x: 241, y: 0, w: 32, h: 48, n: 2 },
  checkpoint: { x: 145, y: 68, w: 16, h: 32, n: 2 },
  umbrella_open: { x: 178, y: 68, w: 36, h: 22, n: 1 },
  locket: { x: 215, y: 68, w: 16, h: 16, n: 4 },
  locket_empty: { x: 280, y: 68, w: 16, h: 16, n: 1 },
  bee: { x: 0, y: 109, w: 16, h: 16, n: 2 },
  lemon: { x: 33, y: 109, w: 16, h: 16, n: 2 },
  frog: { x: 66, y: 109, w: 16, h: 16, n: 3 },
  puff: { x: 115, y: 109, w: 16, h: 16, n: 3 },
  wand: { x: 164, y: 109, w: 16, h: 16, n: 2 },
  umbrella: { x: 197, y: 109, w: 16, h: 16, n: 2 },
  bolt: { x: 230, y: 109, w: 10, h: 16, n: 1 },
  heart: { x: 241, y: 109, w: 12, h: 12, n: 4 },
  sparkle: { x: 0, y: 126, w: 8, h: 8, n: 4 },
  dust: { x: 33, y: 126, w: 8, h: 8, n: 3 },
  raindrop: { x: 58, y: 126, w: 6, h: 8, n: 1 },
} as const;
export type SpriteName = keyof typeof SPR;

/** Tile sheet cells (dash_tiles.json), [column, row] of 16 px. */
export const CELL = {
  ground: (i: number): [number, number] => [i % 8, i >> 3],
  inner: (k: number): [number, number] => [k, 2], // diagonal tl / tr / bl / br open
  alt: (k: number): [number, number] => [4 + k, 2],
  block: [6, 2] as [number, number],
  giftEmpty: [7, 2] as [number, number],
  float: (k: number): [number, number] => [k, 3], // left, middle, right, single
  oneway: (k: number): [number, number] => [4 + k, 3],
  gift: (f: number): [number, number] => [f, 4],
  hazard: [2, 4] as [number, number],
  liquidTop: (f: number): [number, number] => [3 + f, 4],
  liquid: [5, 4] as [number, number],
  tuft: [6, 4] as [number, number],
  flower: [[7, 4], [6, 5], [7, 5]] as [number, number][],
  decor: (k: number): [number, number] => [k, 5], // 6 small
  tall: (k: number): [number, number] => [k, 6], // 4 tall, 16 × 32
  big: [4, 6] as [number, number], // 32 × 32
  signpost: [6, 6] as [number, number], // 16 × 32
  fence: [7, 6] as [number, number],
  bush: [7, 7] as [number, number],
};

const BASE = import.meta.env.BASE_URL;
export const asset = (name: string) => `${BASE}assets/${name}`;

const cache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(name: string): Promise<HTMLImageElement> {
  let p = cache.get(name);
  if (!p) {
    p = new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => { cache.delete(name); rej(new Error(`could not load ${name}`)); };
      im.src = asset(name);
    });
    cache.set(name, p);
  }
  return p;
}

export type Art = { sprites: HTMLImageElement; tiles: HTMLImageElement; bg: HTMLImageElement };
export const loadArt = async (w: World): Promise<Art> => {
  const [sprites, tiles, bg] = await Promise.all([loadImage('dash_sprites.png'), loadImage(`dash_tiles_${w}.png`), loadImage(`dash_bg_${w}.png`)]);
  return { sprites, tiles, bg };
};

/** Draws frame `f` of a sprite with its top-left at (x, y); `flip` mirrors it (the art faces left). */
export function drawSprite(g: CanvasRenderingContext2D, sheet: CanvasImageSource, name: SpriteName, f: number, x: number, y: number, flip = false) {
  const s = SPR[name], fr = Math.max(0, Math.min(s.n - 1, f | 0));
  x = Math.round(x); y = Math.round(y);
  if (!flip) { g.drawImage(sheet, s.x + fr * s.w, s.y, s.w, s.h, x, y, s.w, s.h); return; }
  g.save();
  g.translate(x + s.w, y);
  g.scale(-1, 1);
  g.drawImage(sheet, s.x + fr * s.w, s.y, s.w, s.h, 0, 0, s.w, s.h);
  g.restore();
}

/** CSS for a sprite frame as a background (the HUD and panels are HTML in art px, scaled up with the canvas). */
export const spriteCss = (name: SpriteName, f = 0) => {
  const s = SPR[name];
  return {
    display: 'inline-block', flex: 'none', width: `${s.w}px`, height: `${s.h}px`,
    background: `url(${asset('dash_sprites.png')}) -${s.x + f * s.w}px -${s.y}px no-repeat`, imageRendering: 'pixelated',
  } as const;
};
