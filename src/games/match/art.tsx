// Pastel Match's sweets: 12 × 12 pixel grids drawn as crisp SVG (one character per colour, '.' is empty). Six kinds,
// each its own shape and colour, plus the rainbow sweet; a striped sweet is its kind with white bands and side arrows.
import type { Special } from './engine';

const INK = 'var(--ink)';
type Art = { name: string; grid: string[]; colours: Record<string, string> };

export const SWEETS: Art[] = [
  {
    name: 'strawberry macaron',
    grid: ['............', '...XXXXXX...', '..XAAAAAAX..', '.XALLAAAAAX.', '.XAAAAAAAAX.', '.XDDDDDDDDX.', '.XWWWWWWWWX.', '.XDDDDDDDDX.', '.XAAAAAAAAX.', '..XAAAAAAX..', '...XXXXXX...', '............'],
    colours: { X: INK, A: 'var(--pink-mid)', L: 'var(--pink-pale)', D: '#E07A9C', W: 'var(--cream)' },
  },
  {
    name: 'heart candy',
    grid: ['............', '..XXX..XXX..', '.XAAAXXAAAX.', 'XALLAAAAAAAX', 'XALAAAAAAAAX', 'XAAAAAAAAADX', '.XAAAAAAADX.', '..XAAAAADX..', '...XAAADX...', '....XADX....', '.....XX.....', '............'],
    colours: { X: INK, A: '#C9A3EC', L: '#F3E8FF', D: '#A57FCF' },
  },
  {
    name: 'bow',
    grid: ['............', '.XX......XX.', 'XAAX....XAAX', 'XALAXXXXAAAX', 'XAAAXDDXAAAX', 'XAAAXDDXAAAX', 'XAADXXXXDAAX', '.XX.XAAX.XX.', '...XAAAAX...', '..XAAXXAAX..', '..XAX..XAX..', '..XX....XX..'],
    colours: { X: INK, A: '#8FC8EE', L: '#E6F5FF', D: '#5FA6D6' },
  },
  {
    name: 'cupcake',
    grid: ['.....XX.....', '....XRRX....', '..XXXRXXXX..', '.XAALAAAAAX.', 'XALLAAAAAAAX', 'XAAAAAAAADAX', 'XDAADAADAADX', '.XXXXXXXXXX.', '.XCTCTCTCTX.', '..XTCTCTCX..', '..XTCTCTCX..', '...XXXXXX...'],
    colours: { X: INK, A: '#9FDDB8', L: '#E4FFF0', D: '#6FBF92', R: '#F2667F', C: 'var(--cream)', T: '#F6C9A6' },
  },
  {
    name: 'star cookie',
    grid: ['.....XX.....', '....XAAX....', '....XLAX....', 'XXXXALAAXXXX', 'XAAAAAAAAAAX', '.XAABAAAAAX.', '..XAAAAAAX..', '..XAAAABAX..', '.XAAADDAAAX.', '.XAADXXDAAX.', 'XAADX..XDAAX', 'XXXX....XXXX'],
    colours: { X: INK, A: '#FFD86A', L: '#FFF6CF', D: '#E7B443', B: '#B07A4E' },
  },
  {
    name: 'flower',
    grid: ['....XXXX....', '...XALAAX...', '...XAAAAX...', '.XXXXAAXXXX.', 'XALAAXXAAAAX', 'XAAAXYYXAAAX', 'XAAAXYYXAAAX', 'XAAAAXXAADAX', '.XXXXAAXXXX.', '...XAAAAX...', '...XAADAX...', '....XXXX....'],
    colours: { X: INK, A: '#FFB38A', L: '#FFE6D6', D: '#EE8C62', Y: '#FFE27A' },
  },
];
export const RAINBOW_ART: Art = {
  name: 'rainbow sweet',
  grid: ['....XXXX....', '..XXPPPPXX..', '.XPWPPPPPPX.', '.XYYYYYYYYX.', 'XYYYYYYYYYYX', 'XMMMMMMMMMMX', 'XMMMMMMMMMMX', 'XBBBBBBBBBBX', '.XBBBBBBBBX.', '.XVVVVVVVVX.', '..XXVVVVXX..', '....XXXX....'],
  colours: { X: INK, P: 'var(--pink-mid)', W: '#FFFFFF', Y: '#FFD86A', M: '#9FDDB8', B: '#8FC8EE', V: '#C9A3EC' },
};
const STRIPE_ROWS = new Set([3, 6, 9]);
const ARROWS = ['............', '............', '............', '............', '.X........X.', 'XS........SX', 'XS........SX', '.X........X.', '............', '............', '............', '............'];

const pathOf = (grid: string[], ch: string) =>
  grid.flatMap((row, y) => [...row].map((c, x) => (c === ch ? `M${x} ${y}h1v1h-1z` : ''))).join('');
/** A striped sweet: white bands across its colour, so it reads as "clears this row". */
const striped = (grid: string[]) => grid.map((row, y) => (STRIPE_ROWS.has(y) ? row.replace(/[^.X]/g, 'S') : row));

/** One sweet at `size` px (a multiple of 12 keeps it crisp). */
export function Sweet({ k, sp = 'none', size = 48 }: { k: number; sp?: Special; size?: number }) {
  const art = sp === 'rainbow' || k < 0 ? RAINBOW_ART : SWEETS[k] ?? SWEETS[0]; // a spent rainbow keeps its kind (-1)
  const grid = sp === 'stripe' && k >= 0 ? striped(art.grid) : art.grid;
  const colours = sp === 'stripe' ? { ...art.colours, S: '#FFFFFF' } : art.colours;
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true" style={{ display: 'block' }}>
      {Object.entries(colours).map(([ch, fill]) => <path key={ch} fill={fill} d={pathOf(grid, ch)} />)}
      {sp === 'stripe' && <><path fill={INK} d={pathOf(ARROWS, 'X')} /><path fill="#FFFFFF" d={pathOf(ARROWS, 'S')} /></>}
    </svg>
  );
}

/** A four-point sparkle (3 × 3 art px). */
export const Sparkle = ({ size = 12, colour = '#FFFFFF' }: { size?: number; colour?: string }) => (
  <svg width={size} height={size} viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ display: 'block' }}>
    <path fill={colour} d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
  </svg>
);
