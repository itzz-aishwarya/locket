// A Memory Locket card: a pink back with a gold locket, a cream face with a pixel picture (or a friend's face). It turns
// over with a stepped squash (scaleX), like the rest of the pixel motion, and sparkles when its pair is found.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { Avatar } from '../../avatar/Avatar';
import { PixelIcon } from '../../ui/icons';
import { backIcon, PAL, pictures } from './pictures';

export const FLIP_MS = 260;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Keyframes for the cards (kept here rather than in the global CSS). */
export const CardStyles = () => (
  <style>{`
    .mm-flip { animation: mm-flip ${FLIP_MS}ms steps(6, end) both; }
    @keyframes mm-flip { 0% { transform: scaleX(1); } 50% { transform: scaleX(0); } 100% { transform: scaleX(1); } }
    .mm-spark { animation: mm-spark 0.9s steps(6, end) both; }
    @keyframes mm-spark { 0% { opacity: 0; transform: scale(0.5); } 30% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1.25); } }
    .mm-pop { animation: mm-pop 0.36s steps(4, end) both; }
    @keyframes mm-pop { 0% { transform: scale(1); } 50% { transform: scale(1.08); } 100% { transform: scale(1); } }
    @media (prefers-reduced-motion: reduce) { .mm-flip, .mm-spark, .mm-pop { animation: none; } }
  `}</style>
);

export const Sparkle = ({ left, top, size = 12, cls = 'lk-twinkle', d = 0, colour = '#FFFFFF' }: { left: number | string; top: number | string; size?: number; cls?: string; d?: number; colour?: string }) => (
  <svg class={cls} width={size} height={size} viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left, top, animationDelay: `${d}s`, pointerEvents: 'none' }}>
    <path fill={colour} d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
  </svg>
);

const NAMES: Record<string, string> = { icecream: 'ice cream', lolly: 'lollipop', kitty: 'kitty' };
export const picName = (id: string, faces?: Map<string, { name: string }>) =>
  id.startsWith('f:') ? faces?.get(id.slice(2))?.name ?? 'a friend' : NAMES[id] ?? id;

/** A card's picture, `size` px square. */
export function Picture({ id, size, faces }: { id: string; size: number; faces?: Map<string, { look: Look }> }) {
  if (id.startsWith('f:')) {
    const look = faces?.get(id.slice(2))?.look;
    return <span aria-hidden="true" style={{ width: `${size}px`, height: `${size}px`, display: 'block', overflow: 'hidden', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)' }}>{look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}</span>;
  }
  const set = pictures();
  const grid = set[id] ?? set[Object.keys(set)[0]];
  return <PixelIcon grid={grid} colours={PAL} px={Math.max(1, Math.floor(size / 12))} />;
}

export const BACK = 'var(--pink-mid)';
/** The card back on its own (also for the poster). */
export function Back({ w, h }: { w: number; h: number }) {
  const px = Math.max(2, Math.floor((Math.min(w, h) * 0.5) / 12));
  return (
    <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: BACK, boxShadow: `inset 0 0 0 4px var(--ink), inset 0 0 0 7px ${'#FFD3E1'}, inset 0 -11px 0 0 ${'#E57FA3'}` }}>
      <span style={{ position: 'absolute', left: '11px', top: '11px', width: '4px', height: '4px', background: 'var(--pink-pale)' }} />
      <span style={{ position: 'absolute', right: '11px', bottom: '15px', width: '4px', height: '4px', background: 'var(--pink-pale)' }} />
      <span style={{ marginTop: `-${Math.round(h * 0.04)}px` }}><PixelIcon grid={backIcon()} colours={PAL} px={px} /></span>
    </span>
  );
}
export function Face({ pic, w, h, tint, faces }: { pic: string; w: number; h: number; tint?: string; faces?: Map<string, { look: Look }> }) {
  const size = Math.floor(Math.min(w, h) * 0.68 / 12) * 12 || 12;
  return (
    <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tint ?? 'var(--cream)', boxShadow: 'inset 0 0 0 4px var(--ink), inset 0 -7px 0 0 var(--shade)' }}>
      <Picture id={pic} size={pic.startsWith('f:') ? Math.round(Math.min(w, h) * 0.66) : size} faces={faces} />
    </span>
  );
}

type Props = {
  pic: string; up: boolean; w: number; h: number; label: string;
  tint?: string; // the found colour (whose pair it is); undefined while in play
  faces?: Map<string, { look: Look }>;
  onTap?: () => void;
};
export function Card({ pic, up, w, h, label, tint, faces, onTap }: Props) {
  const [shown, setShown] = useState(up);
  const [flips, setFlips] = useState(0);
  const [spark, setSpark] = useState(false);
  const wasFound = useRef(!!tint);
  useEffect(() => {
    if (up === shown) return;
    if (reduced()) { setShown(up); return; }
    setFlips((f) => f + 1);
    const t = setTimeout(() => setShown(up), FLIP_MS / 2);
    return () => clearTimeout(t);
  }, [up]);
  useEffect(() => {
    if (!tint || wasFound.current) { wasFound.current = !!tint; return; }
    wasFound.current = true;
    const t0 = setTimeout(() => setSpark(true), FLIP_MS);
    const t1 = setTimeout(() => setSpark(false), FLIP_MS + 950);
    return () => { clearTimeout(t0); clearTimeout(t1); };
  }, [!!tint]);
  return (
    <button type="button" aria-label={label} aria-disabled={!onTap} onClick={() => onTap?.()}
      style={{ position: 'relative', width: `${w}px`, height: `${h}px`, padding: 0, border: 0, borderRadius: 0, background: 'transparent', cursor: onTap ? 'pointer' : 'default', flex: 'none' }}>
      <span key={flips} class={flips ? 'mm-flip' : undefined} style={{ position: 'absolute', inset: 0, boxShadow: '0 5px 0 0 var(--ink)' }}>
        <span class={spark ? 'mm-pop' : undefined} style={{ position: 'absolute', inset: 0 }}>
          {shown ? <Face pic={pic} w={w} h={h} tint={tint} faces={faces} /> : <Back w={w} h={h} />}
        </span>
      </span>
      {spark && [[-6, -6, 14], [w - 10, -8, 12], [w - 6, h - 16, 14], [-8, h - 20, 10], [w / 2 - 6, -12, 10]].map(([x, y, s], i) => (
        <Sparkle key={i} left={`${x}px`} top={`${y}px`} size={s} cls="mm-spark" d={i * 0.08} colour={i % 2 ? '#FFD86A' : '#FFFFFF'} />
      ))}
    </button>
  );
}
