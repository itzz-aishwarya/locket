// Petal Dash art (games/dash/*.py → public/assets/dash_*): sprite frames, tile cells and the image loader.
// 1 art px = 1 game px; the game renders at art resolution and the canvas is scaled up crisp.
import { isBoy } from '../../ui/theme';

export type World = 'candy' | 'berry' | 'tea' | 'moon';
export const WORLDS: World[] = ['candy', 'berry', 'tea', 'moon'];
export const WORLD_NAMES: Record<World, string> = { candy: 'Candy Clouds', berry: 'Strawberry Fields', tea: 'Teacup Town', moon: 'Moonlit Garden' };
// Rocket Dash (decision 95): the boy theme plays the same levels in four boy worlds, with stars, coins, a jetpack and a glider
export const BOY_WORLD: Record<World, string> = { candy: 'sky', berry: 'jungle', tea: 'cove', moon: 'forest' };
const WORLD_NAMES_BOY: Record<World, string> = { candy: 'Sky Base', berry: 'Jungle', tea: 'Pirate Cove', moon: 'Night Forest' };
/** The world's art id in this phone's theme (which tile and background sheets to load). */
export const artWorld = (w: World) => (isBoy() ? BOY_WORLD[w] : w);
export const worldName = (w: World) => (isBoy() ? WORLD_NAMES_BOY : WORLD_NAMES)[w];
/** Letterbox / top-of-sky colour per world (the sky layer's top band). */
export const SKY: Record<World, string> = { candy: '#F4C2D8', berry: '#A9D6F2', tea: '#F8D2CC', moon: '#2E2C63' };
const SKY_BOY: Record<World, string> = { candy: '#5E9AD6', berry: '#CFEFD9', tea: '#8FC1EA', moon: '#121A3E' };
export const skyOf = (w: World) => (isBoy() ? SKY_BOY : SKY)[w];
/** The collectibles, power-ups and markers in this phone's theme: hearts and lockets, or stars and coins. */
export const pieces = () => (isBoy() ? PIECES_BOY : PIECES_GIRL);
const PIECES_GIRL = { heart: 'heart', locket: 'locket', locket_empty: 'locket_empty', wand: 'wand', umbrella: 'umbrella', umbrella_open: 'umbrella_open', goal: 'goal', checkpoint: 'checkpoint' } as const;
const PIECES_BOY = { heart: 'star', locket: 'coin', locket_empty: 'coin_empty', wand: 'jetpack', umbrella: 'glider', umbrella_open: 'glider_open', goal: 'goal_boy', checkpoint: 'checkpoint_boy' } as const;
export type Pieces = { [K in keyof typeof PIECES_GIRL]: SpriteName };
/** The words the screens use for them. */
export const words = () => (isBoy() ? WORDS_BOY : WORDS_GIRL);
const WORDS_GIRL = { heart: 'heart', hearts: 'hearts', Hearts: 'Hearts', locket: 'locket', lockets: 'lockets', Lockets: 'Lockets', lives: 'life-hearts', out: 'Out of hearts!' };
const WORDS_BOY = { heart: 'star', hearts: 'stars', Hearts: 'Stars', locket: 'coin', lockets: 'coins', Lockets: 'Coins', lives: 'lives', out: 'Out of lives!' };

/** Sprite frames in dash_sprites.png (dash_sprites.json): frames sit side by side from (x, y), each w × h. */
export const SPR = {
  boss_big: { x: 0, y: 0, w: 80, h: 67, n: 3 },
  boss_frog: { x: 0, y: 68, w: 80, h: 67, n: 3 },
  boss_teapot: { x: 0, y: 136, w: 80, h: 67, n: 3 },
  boss_moon: { x: 0, y: 204, w: 80, h: 67, n: 3 },
  boss_kraken: { x: 0, y: 272, w: 80, h: 67, n: 3 },
  goal: { x: 241, y: 272, w: 32, h: 48, n: 2 },
  goal_boy: { x: 0, y: 340, w: 32, h: 48, n: 2 },
  checkpoint: { x: 210, y: 340, w: 16, h: 32, n: 2 },
  checkpoint_boy: { x: 243, y: 340, w: 16, h: 32, n: 2 },
  umbrella_open: { x: 276, y: 340, w: 36, h: 22, n: 1 },
  glider_open: { x: 0, y: 389, w: 36, h: 22, n: 1 },
  locket: { x: 37, y: 389, w: 16, h: 16, n: 4 },
  locket_empty: { x: 102, y: 389, w: 16, h: 16, n: 1 },
  bee: { x: 119, y: 389, w: 16, h: 16, n: 2 },
  lemon: { x: 152, y: 389, w: 16, h: 16, n: 2 },
  frog: { x: 185, y: 389, w: 16, h: 16, n: 3 },
  puff: { x: 234, y: 389, w: 16, h: 16, n: 3 },
  wand: { x: 283, y: 389, w: 16, h: 16, n: 2 },
  umbrella: { x: 0, y: 412, w: 16, h: 16, n: 2 },
  bolt: { x: 33, y: 412, w: 10, h: 16, n: 1 },
  fly: { x: 44, y: 412, w: 16, h: 16, n: 2 },
  caterpillar: { x: 77, y: 412, w: 16, h: 16, n: 2 },
  grasshopper: { x: 110, y: 412, w: 16, h: 16, n: 3 },
  berry: { x: 159, y: 412, w: 10, h: 16, n: 1 },
  steam: { x: 170, y: 412, w: 16, h: 16, n: 2 },
  teacup: { x: 203, y: 412, w: 16, h: 16, n: 2 },
  sugar: { x: 236, y: 412, w: 16, h: 16, n: 3 },
  sugar_shot: { x: 285, y: 412, w: 10, h: 16, n: 1 },
  bat: { x: 0, y: 429, w: 16, h: 16, n: 2 },
  snail: { x: 33, y: 429, w: 16, h: 16, n: 2 },
  firefly: { x: 66, y: 429, w: 16, h: 16, n: 3 },
  moonbeam: { x: 115, y: 429, w: 10, h: 16, n: 1 },
  drone: { x: 126, y: 429, w: 16, h: 16, n: 2 },
  robot: { x: 159, y: 429, w: 16, h: 16, n: 2 },
  springbot: { x: 192, y: 429, w: 16, h: 16, n: 3 },
  gull: { x: 241, y: 429, w: 16, h: 16, n: 2 },
  crab: { x: 274, y: 429, w: 16, h: 16, n: 2 },
  fish: { x: 0, y: 446, w: 16, h: 16, n: 3 },
  ink_blob: { x: 49, y: 446, w: 10, h: 16, n: 1 },
  coin: { x: 60, y: 446, w: 16, h: 16, n: 4 },
  coin_empty: { x: 125, y: 446, w: 16, h: 16, n: 1 },
  jetpack: { x: 142, y: 446, w: 16, h: 16, n: 2 },
  glider: { x: 175, y: 446, w: 16, h: 16, n: 2 },
  heart: { x: 208, y: 446, w: 12, h: 12, n: 4 },
  star: { x: 257, y: 446, w: 12, h: 12, n: 4 },
  sparkle: { x: 0, y: 463, w: 8, h: 8, n: 4 },
  dust: { x: 33, y: 463, w: 8, h: 8, n: 3 },
  raindrop: { x: 58, y: 463, w: 6, h: 8, n: 1 },
  seed: { x: 65, y: 463, w: 6, h: 8, n: 1 },
  teadrop: { x: 72, y: 463, w: 6, h: 8, n: 1 },
  ink: { x: 79, y: 463, w: 6, h: 8, n: 1 },
} as const;
export type SpriteName = keyof typeof SPR;
export const SHEET: [number, number] = [320, 471]; // dash_sprites.png

/** Each world's creatures (decision 90): the same three roles everywhere (a flier at jump height, a walker, a hopper),
 *  its boss, the boss's two projectiles, and the tint the sky takes in the boss arena. */
export type Skin = { flier: SpriteName; walker: SpriteName; hopper: SpriteName; boss: SpriteName; drop: SpriteName; bolt: SpriteName; arena: string };
export const skinOf = (w: World): Skin => (isBoy() ? SKIN_BOY : SKIN)[w];
const SKIN_BOY: Record<World, Skin> = {
  candy: { flier: 'drone', walker: 'robot', hopper: 'springbot', boss: 'boss_big', drop: 'raindrop', bolt: 'bolt', arena: 'rgba(40,50,110,0.35)' },
  berry: { flier: 'fly', walker: 'caterpillar', hopper: 'grasshopper', boss: 'boss_frog', drop: 'seed', bolt: 'berry', arena: 'rgba(40,90,50,0.3)' },
  tea: { flier: 'gull', walker: 'crab', hopper: 'fish', boss: 'boss_kraken', drop: 'ink', bolt: 'ink_blob', arena: 'rgba(40,40,100,0.35)' },
  moon: { flier: 'bat', walker: 'snail', hopper: 'firefly', boss: 'boss_moon', drop: 'star', bolt: 'moonbeam', arena: 'rgba(10,15,50,0.4)' },
};
export const SKIN: Record<World, Skin> = {
  candy: { flier: 'bee', walker: 'lemon', hopper: 'frog', boss: 'boss_big', drop: 'raindrop', bolt: 'bolt', arena: 'rgba(120,100,160,0.3)' },
  berry: { flier: 'fly', walker: 'caterpillar', hopper: 'grasshopper', boss: 'boss_frog', drop: 'seed', bolt: 'berry', arena: 'rgba(90,140,80,0.22)' },
  tea: { flier: 'steam', walker: 'teacup', hopper: 'sugar', boss: 'boss_teapot', drop: 'teadrop', bolt: 'sugar_shot', arena: 'rgba(200,140,120,0.22)' },
  moon: { flier: 'bat', walker: 'snail', hopper: 'firefly', boss: 'boss_moon', drop: 'star', bolt: 'moonbeam', arena: 'rgba(40,30,90,0.35)' },
};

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
  const a = artWorld(w);
  const [sprites, tiles, bg] = await Promise.all([loadImage('dash_sprites.png'), loadImage(`dash_tiles_${a}.png`), loadImage(`dash_bg_${a}.png`)]);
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
