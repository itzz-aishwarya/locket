// Petal Dash's pixel UI, in art px (the HUD layer is scaled up with the canvas): cream chips with a 2-px ink ring and a
// chunky shadow (the app's 4-px ring at 2×), pink accents, Pixelify Sans in capitals, and little pixel icons.
import type { ComponentChildren } from 'preact';
import { spriteCss, type SpriteName } from './assets';

export const INK = 'var(--ink)', CREAM = 'var(--cream)', PINK = 'var(--pink)', PINK_D = 'var(--pink-dark)', PINK_L = 'var(--pink-light)', BUTTER = '#FFE6A1';
export const ring = (c = INK, w = 2) => `0 -${w}px 0 0 ${c}, 0 ${w}px 0 0 ${c}, -${w}px 0 0 0 ${c}, ${w}px 0 0 0 ${c}`;
export const raised = (d = 2) => `${ring()}, 0 ${2 + d}px 0 0 ${INK}`;

export const ICON = {
  clock: ['.KKKKK.', 'KCCKCCK', 'KCCKCCK', 'KCCKKCK', 'KCCCCCK', 'KCCCCCK', '.KKKKK.'],
  pause: ['KK.KK', 'KK.KK', 'KK.KK', 'KK.KK', 'KK.KK', 'KK.KK', 'KK.KK'],
  left: ['....KK', '...KKK', '..KKKK', '.KKKKK', 'KKKKKK', '.KKKKK', '..KKKK', '...KKK', '....KK'],
  up: ['....K....', '...KKK...', '..KKKKK..', '.KKKKKKK.', 'KKKKKKKKK', '...KKK...', '...KKK...', '...KKK...'],
  back: ['...KK', '..KK.', '.KK..', 'KK...', '.KK..', '..KK.', '...KK'],
  replay: ['..KKK.K', '.K...KK', 'K...KKK', 'K......', 'K.....K', '.K...K.', '..KKK..'],
  home: ['...K...', '..KKK..', '.KKKKK.', 'KKKKKKK', '.KK.KK.', '.KK.KK.', '.KKKKK.'],
  next: ['K...', 'KK..', 'KKK.', 'KKKK', 'KKK.', 'KK..', 'K...'],
  play: ['K....', 'KK...', 'KKK..', 'KKKK.', 'KKKKK', 'KKKK.', 'KKK..', 'KK...', 'K....'],
  heart: ['.KK.KK.', 'KHHKHHK', 'KHWHHHK', 'KHHHHHK', '.KHHHK.', '..KHK..', '...K...'],
  star: ['....K....', '...KYK...', 'KKKKYKKKK', 'KYYYWYYYK', '.KYYYYYK.', '..KYYYK..', '.KYYKYYK.', '.KYK.KYK.', '.KK...KK.'],
  trophy: ['.KKKKKKK.', 'KKYYWYYKK', 'K.KYYYK.K', '.KKYYYKK.', '...KYK...', '...KYK...', '..KKKKK..', '..KKKKK..'],
  cloud: ['...KKK....', '..KCCCK.K.', '.KKCCCCKCK', 'KCCCCCCCCK', 'KCCCCCCCCK', '.KKKKKKKK.'],
};

/** A pixel icon from a char grid (K ink, C cream, H/W/Y take colours). */
export function Px({ grid, colours = {}, style }: { grid: string[]; colours?: Record<string, string>; style?: Record<string, string | number> }) {
  const pal: Record<string, string> = { K: INK, C: CREAM, W: '#FFFFFF', H: 'var(--pink-hot)', Y: '#FFD86A', ...colours };
  const runs: preact.JSX.Element[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (c === '.' || !pal[c]) { x++; continue; }
      let e = x;
      while (e < row.length && row[e] === c) e++;
      runs.push(<rect key={`${x},${y}`} x={x} y={y} width={e - x} height={1} fill={pal[c]} />);
      x = e;
    }
  });
  const w = Math.max(...grid.map((r) => r.length)), h = grid.length;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} shape-rendering="crispEdges" aria-hidden="true" style={{ display: 'block', flex: 'none', ...style }}>{runs}</svg>;
}

export const Sprite = ({ name, f = 0, style }: { name: SpriteName; f?: number; style?: Record<string, string | number> }) => <span aria-hidden="true" style={{ ...spriteCss(name, f), ...style }} />;

/** A cream chip (the HUD's panels). */
export const Chip = ({ children, face = CREAM, style, label }: { children: ComponentChildren; face?: string; style?: Record<string, string | number>; label?: string }) => (
  <div role={label ? 'status' : undefined} aria-label={label} style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '12px', padding: '0 4px', background: face, boxShadow: raised(), ...style }}>{children}</div>
);

export const Btn = ({ children, onClick, pink, label, style, disabled }: { children: ComponentChildren; onClick: () => void; pink?: boolean; label?: string; style?: Record<string, string | number>; disabled?: boolean }) => (
  <button type="button" class="db-btn" aria-label={label} disabled={disabled} onClick={onClick}
    style={{ background: pink ? PINK : CREAM, boxShadow: `${raised()}, inset 0 -2px 0 0 ${pink ? PINK_D : 'var(--shade)'}`, ...style }}>{children}</button>
);

export const CSS = `
.dash { font-family: 'Pixelify Sans', sans-serif; color: ${INK}; font-variant-ligatures: none; -webkit-user-select: none; user-select: none; }
.dash * { box-sizing: border-box; font-variant-ligatures: none; }
.dash .db-t { font-size: 9px; line-height: 10px; font-weight: 700; letter-spacing: .3px; text-transform: uppercase; white-space: nowrap; }
.dash .db-btn { display: flex; align-items: center; justify-content: center; gap: 3px; padding: 0; border: 0; border-radius: 0; color: ${INK}; cursor: pointer; font-family: inherit; }
.dash .db-btn:not([disabled]):active { transform: translateY(2px) !important; }
.dash .db-btn:focus-visible { outline: 1px dashed ${INK}; outline-offset: 3px; }
.dash .db-pop { animation: db-pop .35s steps(5) both; }
@keyframes db-pop { from { transform: scale(.3); opacity: 0; } 60% { transform: scale(1.2); opacity: 1; } to { transform: none; } }
.dash .db-in { animation: db-in .3s steps(5) both; }
@keyframes db-in { from { transform: translateY(8px); opacity: 0; } to { transform: none; opacity: 1; } }
.dash .db-bob { animation: db-bob 1.2s steps(4) infinite; }
@keyframes db-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
.dash .db-shake { animation: db-shake .3s steps(6); }
@keyframes db-shake { 0%, 100% { transform: none; } 25% { transform: translateX(-2px); } 75% { transform: translateX(2px); } }
.dash .db-banner { animation: db-banner 2.4s steps(12) both; }
@keyframes db-banner { 0% { transform: translateY(-6px); opacity: 0; } 12%, 80% { transform: none; opacity: 1; } 100% { transform: translateY(-6px); opacity: 0; } }
.dash-hint { animation: db-hint 3.2s steps(16) both; }
@keyframes db-hint { 0% { opacity: 0; } 10%, 82% { opacity: 1; } 100% { opacity: 0; } }
.dash-hint i { display: inline-block; animation: db-turn 1.6s steps(8) infinite; font-style: normal; }
@keyframes db-turn { 0%, 30% { transform: rotate(0); } 70%, 100% { transform: rotate(90deg); } }
@media (prefers-reduced-motion: reduce) { .dash .db-pop, .dash .db-in, .dash .db-bob, .dash .db-shake, .dash-hint i { animation: none; } }
`;
