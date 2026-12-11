// Small pixel icons shared by the screens (drawn on the same 1-art-px grid as everything else).
import emblem from './emblem.svg?raw';
import { isBoy } from './theme';

// the locket in the theme's colours (decision 93)
const themedEmblem = emblem.replace(/#5A3A57/gi, 'var(--ink)').replace(/#F7B9CB/gi, 'var(--pink)').replace(/#fbd8e2/gi, 'var(--pink-light)').replace(/#d996b1/gi, 'var(--pink-dark)');
export const Emblem = () => <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: themedEmblem }} style={{ display: 'block', lineHeight: 0 }} />;

export const ArrowRight = () => (
  <svg width="12" height="20" viewBox="0 0 3 5" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="currentColor" d="M0 0h1v1H0zM1 1h1v1H1zM2 2h1v1H2zM1 3h1v1H1zM0 4h1v1H0z" />
  </svg>
);

export const Pen = () => (
  <svg width="16" height="16" viewBox="0 0 4 4" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="var(--pink-dark)" d="M3 0h1v1H3zM2 1h1v1H2zM1 2h1v1H1z" />
    <path fill="var(--ink)" d="M0 3h1v1H0z" />
  </svg>
);

export const Tick = ({ colour = 'var(--ink)' }: { colour?: string }) => (
  <svg width="16" height="12" viewBox="0 0 4 3" aria-hidden="true" shape-rendering="crispEdges">
    <path fill={colour} d="M0 1h1v1H0zM1 2h1v1H1zM2 1h1v1H2zM3 0h1v1H3z" />
  </svg>
);

/** 7×7 tab icons: X = ink, P = pink accent. */
const TAB_ICONS: Record<string, string[]> = {
  skin: ['.XXXXX.', 'X.....X', 'X.X.X.X', 'X.....X', 'XP...PX', 'X..X..X', '.XXXXX.'],
  hair: ['..XXX..', '.XXXXX.', 'XXXXXXX', 'XX...XX', 'X.....X', 'X.....X', 'X.....X'],
  eyes: ['.......', '.XXXXX.', 'X..X..X', 'X.XXX.X', 'X..X..X', '.XXXXX.', '.......'],
  outfit: ['.X...X.', '.XX.XX.', '..XPX..', '.XXXXX.', '.XXXXX.', 'XXXXXXX', 'XXXXXXX'],
  me: ['.XX.XX.', 'XPPXPPX', 'XPPPPPX', '.XPPPX.', '..XPX..', '...X...', '.......'],
};
const pathOf = (grid: string[], ch: string) =>
  grid.flatMap((row, y) => [...row].map((c, x) => (c === ch ? `M${x} ${y}h1v1h-1z` : ''))).join('');

export const TabIcon = ({ id, size = 28 }: { id: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="var(--ink)" d={pathOf(TAB_ICONS[id], 'X')} />
    <path fill="var(--pink-dark)" d={pathOf(TAB_ICONS[id], 'P')} />
  </svg>
);

/** Loading: three pixel dots lighting up in turn, and what is loading. */
export const Loader = ({ label = 'Loading…' }: { label?: string }) => (
  <span role="status" aria-live="polite" style={{ margin: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: 'var(--ink-2)' }}>
    <span aria-hidden="true" style={{ display: 'flex', gap: '8px' }}>
      {[0, 1, 2].map((i) => <span key={i} class="lk-dot" style={{ width: '10px', height: '10px', background: 'var(--pink-dark)', boxShadow: 'var(--ring-2)', animationDelay: `${i * 0.2}s` }} />)}
    </span>
    <span style={{ fontSize: '14px', lineHeight: '18px', fontWeight: 700 }}>{label}</span>
  </span>
);

/** Any small pixel icon from a character grid: each character is one colour ('.' is empty). */
export const PixelIcon = ({ grid, colours, px = 3 }: { grid: string[]; colours: Record<string, string>; px?: number }) => (
  <svg width={grid[0].length * px} height={grid.length * px} viewBox={`0 0 ${grid[0].length} ${grid.length}`} shape-rendering="crispEdges" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
    {Object.entries(colours).map(([ch, fill]) => <path key={ch} fill={fill} d={pathOf(grid, ch)} />)}
  </svg>
);
const C = { X: 'var(--ink)', P: 'var(--pink-dark)', C: 'var(--cream)', W: '#E9B87A', B: '#8FC8EE', Y: '#FFD86A' };
/** The app's bar icons (V2): Heartbeat, Chat, Games, a gift (invite), a camera, a lock. */
const HEART = { grid: ['.XX.XX.', 'XPPXPPX', 'XPPPPPX', '.XPPPX.', '..XPX..', '...X...'], colours: C };
const STAR = { grid: ['....X....', '...XPX...', 'XXXXPXXXX', '.XPPPPPX.', '..XPPPX..', '..XPPPX..', '.XPX.XPX.', 'XX.....XX'], colours: C };
export const ICONS = {
  /** the app's heart; a star in a boy's hideout */
  get heart() { return isBoy() ? STAR : HEART; },
  chat: { grid: ['XXXXXXXX', 'XCCCCCCX', 'XCXCXCCX', 'XCCCCCCX', 'XXXXXXXX', '.XX.....', '.X......'], colours: C },
  games: { grid: ['.XXXXXXXX.', 'XCCCCCCCCX', 'XCXCCCCPCX', 'XXXXCCPCPX', 'XCXCCCCPCX', 'XCCCXXCCCX', '.XXX..XXX.'], colours: C },
  gift: { grid: ['XXXXXXX', 'XPPXPPX', 'XXXXXXX', '.XCXCX.', '.XCXCX.', '.XXXXX.'], colours: C },
  camera: { grid: ['...XXX...', 'XXXXXXXXX', 'XCCCCCCCX', 'XCCXXXCCX', 'XCXPPPXCX', 'XCCXXXCCX', 'XCCCCCCCX', 'XXXXXXXXX'], colours: C },
  lock: { grid: ['..XXX..', '.X...X.', '.X...X.', 'XXXXXXX', 'XCCXCCX', 'XCCXCCX', 'XXXXXXX'], colours: C },
};
