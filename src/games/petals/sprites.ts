// Catch the Petals: the pixel art, as character grids (one character per art px, '.' is empty) in the app's palette.
// The game paints them onto small canvases once and scales them up crisply; the poster and panels use them as SVG.

export const INK = '#5A3A57';
export const PAL: Record<string, string> = {
  X: INK, P: '#F7B9CB', L: '#FFE3EC', D: '#E98AA8', W: '#FFFBF6', w: '#E9DCEB', Y: '#FFD86A', O: '#E9A94F',
  R: '#F0607A', r: '#C9405E', G: '#8BCB6B', g: '#5E9E4E', B: '#A8743F', K: '#3E2A3C', C: '#DFF1FB', S: '#FFF2B0',
  N: '#E9B87A', n: '#C98F52', E: '#C9B6C6',
  // the boy theme's colours (decision 96): steel, teal, blue, rock, flame
  M: '#93A4BB', m: '#55658A', T: '#2EE6D6', U: '#8FC1EA', u: '#3F7FD0', A: '#A9B8CC', a: '#7F8FB0', V: '#C9B6E3', F: '#FFB36B', f: '#F08A4B',
};

export type Grid = string[];

/** A single drifting cherry-blossom petal. */
export const PETAL: Grid = ['...XX..', '..XPPX.', '.XPLPPX', 'XPLPPX.', 'XPPPX..', '.XXX...'];
/** A pink four-petal blossom and a white daisy (1 point each). */
export const BLOSSOM: Grid = ['...XXX...', '..XPLPX..', '.XXPPPXX.', 'XPLXYXPPX', 'XPPYOYPPX', 'XPPXYXPDX', '.XXPPDXX.', '..XPDDX..', '...XXX...'];
export const DAISY: Grid = ['...XXX...', '..XWWWX..', '.XXWWWXX.', 'XWWXYXWWX', 'XWWYOYWwX', 'XWWXYXwwX', '.XXWwwXX.', '..XWwwX..', '...XXX...'];
/** Fruit (2 points). */
export const STRAWBERRY: Grid = ['...g.g...', '..gGGGg..', '.XXGgGXX.', 'XRLXXXRRX', 'XRLRRYRRX', 'XRRYRRRrX', '.XRRRYrX.', '.XRYRRrX.', '..XRrrX..', '...XXX...'];
export const APPLE: Grid = ['....B....', '....BGG..', '.XXXBXXX.', 'XRRLRRRRX', 'XRLRRRRrX', 'XRRRRRRrX', 'XRRRRRRrX', '.XRRRRrX.', '..XXXXX..'];
/** The rare golden heart (5 points). */
export const GOLD: Grid = ['.XX...XX.', 'XYYX.XYYX', 'XYWYXYYOX', 'XYYYYYYOX', '.XYYYYOX.', '..XYYOX..', '...XOX...', '....X....'];
/** Bugs to dodge: a ladybird, and a bee in two wing frames. */
export const LADYBIRD: Grid = ['..X...X..', '...XXX...', '..XKKKX..', '.XRRKRRX.', 'XRKRKRKRX', 'XRRRKRRrX', 'XRKRKRKrX', '.XRRKRrX.', '..XXXXX..'];
export const BEE: [Grid, Grid] = [
  ['...XX.XX...', '..XCCXCCX..', '...XCXCX...', '..XXXXXXX..', '.XYKYYKYYX.', 'XKWKYYKYYXX', '.XYKYYKYYX.', '..XXXXXXX..'],
  ['...........', '...........', '.XXCCXCCXX.', '..XXXXXXX..', '.XYKYYKYYX.', 'XKWKYYKYYXX', '.XYKYYKYYX.', '..XXXXXXX..'],
];
/** The wicker basket held in front of you. */
export const BASKET: Grid = [
  'XXXXXXXXXXXXXXXXXX',
  'XNNNNNNNNNNNNNNNNX',
  'XXXXXXXXXXXXXXXXXX',
  '.XNnNNnNNnNNnNNnX.',
  '.XnNNnNNnNNnNNnNX.',
  '.XNNnNNnNNnNNnNNX.',
  '..XnNNnNNnNNnNNX..',
  '..XXXXXXXXXXXXXX..',
];
/** Hearts for lives, full and lost. */
export const HEART: Grid = ['.XX.XX.', 'XDLXDDX', 'XDDDDDX', '.XDDDX.', '..XDX..', '...X...'];
export const HEART_EMPTY: Grid = ['.XX.XX.', 'XEEXEEX', 'XEEEEEX', '.XEEEX.', '..XEX..', '...X...'];
export const SPARKLE: Grid = ['.W.', 'WWW', '.W.'];
export const CLOUD: Grid = ['.....XXXX.......', '...XXWWWWXX.....', '..XWWWWWWWWXXX..', '.XWWWWWWWWWWWWX.', 'XWWWWWWWWWWWWWWX', 'XwwWWWWWWWWWwwwX', '.XXXXXXXXXXXXXX.'];
export const PAUSE: Grid = ['XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX'];

/** Paints a grid onto its own 1-px-per-art-px canvas, to be drawn scaled with smoothing off. */
export function paint(grid: Grid): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = grid[0].length;
  c.height = grid.length;
  const g = c.getContext('2d')!;
  grid.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = PAL[ch] ?? INK;
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}

/** Colours for a grid in PixelIcon form (only the characters it uses). */
export const colours = (grid: Grid) => Object.fromEntries([...new Set(grid.join(''))].filter((c) => c !== '.').map((c) => [c, PAL[c] ?? INK]));

// ---------- the boy theme: Catch the Comets (decision 96) ----------
/** A comet fragment (the petal). */
export const COMET: Grid = ['XX.....', 'XUUX...', '.XUUX..', '..XUUXX', '...XUWX', '....XX.'];
/** A star bit and a moon rock (1 point each). */
export const STARBIT: Grid = ['....X....', '...XYX...', 'XXXXYXXXX', 'XYYYWYYYX', '.XYYYYYX.', '..XYYYX..', '.XYYXYYX.', '.XYX.XYX.', '.XX...XX.'];
export const MOONROCK: Grid = ['...XXX...', '..XAAAX..', '.XAAaAAX.', 'XAAAAAAaX', 'XAaAAAAaX', 'XAAAAaAaX', '.XAAAAaX.', '..XaaaX..', '...XXX...'];
/** A gem and a gold bolt (2 points). */
export const GEM: Grid = ['..XXXXX..', '.XUWUUUX.', 'XUUUUUUuX', 'XXXXXXXXX', '.XUUUUuX.', '.XUUUUuX.', '..XUUuX..', '...XUX...', '....X....'];
export const BOLT: Grid = ['.....XX..', '....XYYX.', '...XYYX..', '..XYYYXXX', '.XYYYYYYX', '.XXXXYYX.', '....XYX..', '...XYX...', '...XX....'];
/** The rare gold star (5 points). */
export const GOLD_STAR: Grid = ['....X....', '...XYX...', 'XXXXYXXXX', 'XYYYWYYYX', '.XYYYYYX.', '..XYYYX..', '.XYYXYYX.', '.XX...XX.'];
/** Hazards: an asteroid, and a UFO in two frames. */
export const ASTEROID: Grid = ['..XXXXX..', '.XAAAaAX.', 'XAaAAAAaX', 'XAAAAaAAX', 'XAAaAAAaX', 'XaAAAAaaX', '.XAAaAaX.', '..XXXXX..', '.........'];
export const UFO: [Grid, Grid] = [
  ['....XXX....', '...XTWTX...', '..XXXXXXX..', '.XMMMMMMMX.', 'XMYMMYMMYMX', '.XXXXXXXXX.', '...X.X.X...', '...........'],
  ['....XXX....', '...XTTTX...', '..XXXXXXX..', '.XMMMMMMMX.', 'XMMYMMYMMMX', '.XXXXXXXXX.', '....X.X....', '...X...X...'],
];
/** The steel bucket held in front of you. */
export const BUCKET: Grid = [
  'XXXXXXXXXXXXXXXXXX',
  'XMMMMMMMMMMMMMMMMX',
  'XXXXXXXXXXXXXXXXXX',
  '.XmMMMMMMMMMMMMmX.',
  '.XmMMMMMMMMMMMMmX.',
  '.XmmMMMMMMMMMMmmX.',
  '..XmmmmmmmmmmmmX..',
  '..XXXXXXXXXXXXXX..',
];
/** Stars for lives, full and lost. */
export const STAR_LIFE: Grid = ['...X...', '..XYX..', 'XXXYXXX', '.XYYYX.', '..XYX..', '.XYXYX.', '.X...X.'];
export const STAR_EMPTY: Grid = ['...X...', '..XEX..', 'XXXEXXX', '.XEEEX.', '..XEX..', '.XEXEX.', '.X...X.'];
export const PLANET: Grid = ['.....XXXXXX.....', '...XXUUUUUUXX...', '..XUUUUUUUUUUX..', '.XUUUUUUUUUUUUX.', 'XUUUUUUUUUUUUUUX', 'XuuUUUUUUUUUuuuX', '.XXXXXXXXXXXXXX.'];
/** The two scenes (decision 97): a meadow of petals and fruit, or space with comets and gems. Picked on the start panel, remembered. */
export type Scene = 'meadow' | 'space';
const SCENE_KEY = 'locket.petals.scene';
export function currentScene(): Scene { try { return localStorage.getItem(SCENE_KEY) === 'space' ? 'space' : 'meadow'; } catch { return 'meadow'; } }
export function setScene(s: Scene) { try { localStorage.setItem(SCENE_KEY, s); } catch { /* this session only */ } }
export const thingsFor = (scene: Scene) => (scene === 'space'
  ? { petal: COMET, blossom: STARBIT, daisy: MOONROCK, fruitA: GEM, fruitB: BOLT, gold: GOLD_STAR, bugA: ASTEROID, bugB: UFO, basket: BUCKET, life: STAR_LIFE, lifeEmpty: STAR_EMPTY, cloud: PLANET }
  : { petal: PETAL, blossom: BLOSSOM, daisy: DAISY, fruitA: STRAWBERRY, fruitB: APPLE, gold: GOLD, bugA: LADYBIRD, bugB: BEE, basket: BASKET, life: HEART, lifeEmpty: HEART_EMPTY, cloud: CLOUD });
export const things = () => thingsFor(currentScene());
