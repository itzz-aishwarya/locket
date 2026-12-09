import { GLYPHS } from '../lib/glyphs';

/** Numbers in Locket's own 3×5 pixel digits (decision 31): z screen px per pixel (2, 3 or 4 for 12/16/20 px text). */
export function Digits({ value, z = 3, label }: { value: string | number; z?: number; label?: string }) {
  const text = String(value);
  let x = 0, d = '';
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (!g) { x += 2; continue; }
    g.forEach((row, r) => [...row].forEach((c, col) => { if (c === '#') d += `M${x + col} ${r}h1v1h-1z`; }));
    x += g[0].length + 1;
  }
  const w = Math.max(1, x - 1);
  return (
    <svg role="img" aria-label={label ?? text} width={w * z} height={5 * z} viewBox={`0 0 ${w} 5`} shape-rendering="crispEdges" style={{ flex: 'none', display: 'inline-block', verticalAlign: 'middle' }}>
      <path fill="currentColor" d={d} />
    </svg>
  );
}

export const Coin = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 7 7" aria-hidden="true" shape-rendering="crispEdges" style={{ flex: 'none' }}>
    <path fill="#C4873E" d="M2 0h3v1H2zM1 1h1v1H1zM5 1h1v1H5zM0 2h1v3H0zM6 2h1v3H6zM1 5h1v1H1zM5 5h1v1H5zM2 6h3v1H2z" />
    <path fill="#FFDA87" d="M2 1h3v1H2zM1 2h5v3H1zM2 5h3v1H2z" />
    <path fill="#FFFFFF" d="M3 2h1v1H3zM2 3h1v1H2z" />
  </svg>
);
