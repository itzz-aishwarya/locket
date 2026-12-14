// Wrap It Up!'s poster on its Games card, alive: you (your own avatar) walk in pushing a mint gift onto the heart, it turns gold with a
// burst of sparkles and she hops, then the scene fades and plays again. Hearts float on the wallpaper; the gold gifts
// twinkle. Everything is the game's own art at 2× (gen_art.py); with reduced motion it shows the finished moment.
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { useProfile } from '../../state/profile';
import { gameName } from '../../wrap/engine';
import { isBoy } from '../theme';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;
const LOOP = 5200, PUSH_FROM = 400, PUSH_TO = 3000, DIST = 76; // ms; the push covers 76 px
const S = 88; // a 44-px cell at 2×

const Sparkle = ({ left, top, d = 0, size = 12 }: { left: number; top: number; d?: number; size?: number }) => (
  <svg class="lk-twinkle" width={size} height={size} viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, animationDelay: `${d}s` }}>
    <path fill="#FFFFFF" d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
  </svg>
);
const Heart = ({ left, top, d }: { left: number; top: number; d: number }) => (
  <span class="lk-bob" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, display: 'flex', animationDelay: `${d}s` }}>
    <svg width="18" height="16" viewBox="0 0 9 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="var(--pink-mid)" d="M1 0h2v1H1zM6 0h2v1H6zM0 1h9v3H0zM1 4h7v1H1zM2 5h5v1H2zM3 6h3v1H3zM4 7h1v1H4z" /><path fill="var(--pink-pale)" d="M1 1h1v1H1z" /></svg>
  </span>
);
const tile = (i: number) => `url(${asset(isBoy() ? 'wrap_tiles_boy_1.png' : 'wrap_tiles.png')}) ${-i * S}px 0 / ${13 * S}px ${S}px no-repeat`;
const Star = ({ left, top, d }: { left: number; top: number; d: number }) => (
  <span class="lk-bob" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, display: 'flex', animationDelay: `${d}s` }}>
    <svg width="18" height="16" viewBox="0 0 9 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#FFE6A1" d="M4 0h1v1H4zM3 1h3v1H3zM0 2h9v1H0zM1 3h7v1H1zM2 4h5v1H2zM2 5h5v1H2zM1 6h3v1H1zM5 6h3v1H5zM0 7h2v1H0zM7 7h2v1H7z" /></svg>
  </span>
);

/** `still` shows the finished moment without animating (the small cards in Chat). */
export function WrapPoster({ width = 350, height = 200, still: fixed = false, title = true }: { width?: number; height?: number; still?: boolean; title?: boolean }) {
  const profile = useProfile();
  const still = fixed || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [t, setT] = useState(still ? PUSH_TO + 600 : 0);
  useEffect(() => {
    if (still) return;
    let raf = 0, last = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (now - last >= 80) { last = now; setT((now - t0) % LOOP); } // ~12 steps a second, like the pixel art
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const p = Math.min(1, Math.max(0, (t - PUSH_FROM) / (PUSH_TO - PUSH_FROM)));
  const dx = Math.round((p * DIST) / 4) * 4;
  const pushing = t >= PUSH_FROM && t < PUSH_TO;
  const bob = pushing && Math.floor(t / 110) % 2 ? -4 : 0;
  const done = t >= PUSH_TO;
  const hop = t >= PUSH_TO + 150 && t < PUSH_TO + 450 ? -8 : 0;
  const fade = t < PUSH_FROM ? t / PUSH_FROM : t > LOOP - 500 ? (LOOP - t) / 500 : 1;
  const burst = done && t < PUSH_TO + 1400;

  return (
    <div role="img" aria-label={isBoy() ? 'Cargo Crew: you push a crate onto an X mark in a cargo bay' : 'Wrap It Up!: you push a gift box onto a heart in a pink gift shop'} style={{ position: 'relative', width: `${width}px`, height: `${height}px`, overflow: 'hidden', background: `url(${asset(isBoy() ? 'wrap_poster_bg_boy.png' : 'wrap_poster_bg.png')}) 0 0 / 350px 200px no-repeat`, imageRendering: 'pixelated' }}>
      {(isBoy() ? [Star, Star, Star] : [Heart, Heart, Heart]).map((Bob, i) => <Bob key={i} left={[96, 200, 170][i]} top={[58, 22, 70][i]} d={[0, 0.9, 1.6][i]} />)}
      <Sparkle left={262} top={44} d={0.2} />
      <Sparkle left={330} top={92} d={1.1} />
      <Sparkle left={300} top={60} d={0.7} />

      <span aria-hidden="true" style={{ position: 'absolute', left: '214px', top: '104px', width: `${S}px`, height: `${S}px`, background: tile(2), imageRendering: 'pixelated' }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: `${138 + dx}px`, top: '104px', width: `${S}px`, height: `${S}px`, opacity: fade, background: tile(done ? 9 : 5), imageRendering: 'pixelated' }} />
      {burst && [[-6, -6], [36, -14], [80, -4], [-10, 40], [86, 44]].map(([x, y], i) => (
        <Sparkle key={i} left={214 + x} top={104 + y} size={i % 2 ? 12 : 9} d={i * 0.12} />
      ))}
      {profile && (
        <span aria-hidden="true" style={{ position: 'absolute', left: `${52 + dx}px`, top: `${74 + hop + bob}px`, opacity: fade }}>
          <Avatar look={profile.look} width={82} height={120} alive />
        </span>
      )}

      {title && <span class="on-scene-title" style={{ position: 'absolute', left: '14px', top: '8px', fontSize: '30px', lineHeight: '34px', fontWeight: 700 }}>{gameName()}</span>}
    </div>
  );
}
