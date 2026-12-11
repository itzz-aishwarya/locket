// Dress-Up Day's little pixel pieces: the crown, a heart, sparkles, the pedestal and a themed stage with an avatar on it.
import type { ComponentChildren } from 'preact';
import { Avatar } from '../../avatar/Avatar';
import type { Look } from '../../avatar/catalog';
import { PixelIcon } from '../../ui/icons';
import type { Theme } from './themes';

export const INK = 'var(--ink)';

const CROWN = ['.X...X...X.', 'XYX.XYX.XYX', 'XYYXYYYXYYX', 'XYYYYPYYYYX', 'XYWYYYYYWYX', 'XYYYYYYYYYX', 'XXXXXXXXXXX'];
export const Crown = ({ px = 3, dim = false }: { px?: number; dim?: boolean }) => (
  <PixelIcon grid={CROWN} colours={{ X: INK, Y: dim ? 'var(--shade-3)' : '#FFD86A', P: dim ? 'var(--shade-3)' : 'var(--pink-dark)', W: '#FFFFFF' }} px={px} />
);

const HEART = ['.XX.XX.', 'XPPXPPX', 'XPWPPPX', 'XPPPPPX', '.XPPPX.', '..XPX..', '...X...'];
export const Heart = ({ on, px = 3 }: { on: boolean; px?: number }) => (
  <PixelIcon grid={HEART} colours={{ X: INK, P: on ? 'var(--pink-dark)' : 'var(--cream)', W: on ? 'var(--pink-pale)' : 'var(--cream)' }} px={px} />
);

export const Sparkle = ({ left, top, d = 0, size = 12, colour = '#FFFFFF' }: { left: number; top: number; d?: number; size?: number; colour?: string }) => (
  <svg class="lk-twinkle" width={size} height={size} viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, animationDelay: `${d}s` }}>
    <path fill={colour} d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
  </svg>
);

/** A round-topped pedestal, 30×8 art px. */
export const Pedestal = ({ px, colour = 'var(--pink)' }: { px: number; colour?: string }) => (
  <svg width={30 * px} height={8 * px} viewBox="0 0 30 8" shape-rendering="crispEdges" aria-hidden="true" style={{ display: 'block' }}>
    <path fill="var(--cream)" d="M2 1h26v2H2z" />
    <path fill={colour} d="M1 4h28v3H1z" />
    <path fill="#FFFFFF" fill-opacity=".45" d="M1 4h28v1H1zM4 5h1v1H4zM9 5h1v1H9zM14 5h1v1h-1zM19 5h1v1h-1zM24 5h1v1h-1z" />
    <path fill={INK} d="M2 0h26v1H2zM1 1h1v2H1zM28 1h1v2h-1zM0 3h30v1H0zM0 4h1v3H0zM29 4h1v3h-1zM0 7h30v1H0z" />
  </svg>
);

/** A small square face crop of a look (for lists). */
export const Face = ({ look, size }: { look?: Look; size: number }) => (
  <span aria-hidden="true" style={{ flex: 'none', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)' }}>
    {look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}
  </span>
);

/**
 * A themed stage: the theme's sky, its floor, a spotlight and a look standing on a pedestal (px art px per art px).
 * `crown` floats a crown above the head; children are laid over the stage (tags, labels).
 */
export function Stage({ theme, look, px, height, crown = false, alive = true, label, children }: {
  theme: Theme; look: Look; px: number; height: number; crown?: boolean; alive?: boolean; label?: string; children?: ComponentChildren;
}) {
  const avW = 34 * px, avH = 50 * px, pedH = 8 * px, floorH = Math.round(height * 0.24);
  return (
    <div role={label ? 'img' : undefined} aria-label={label} style={{ position: 'relative', width: '100%', height: `${height}px`, overflow: 'hidden', background: `linear-gradient(${theme.sky[0]}, ${theme.sky[1]})` }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: 0, width: `${avW * 1.6}px`, height: `${height - floorH}px`, transform: 'translateX(-50%)', background: 'linear-gradient(rgba(255,255,255,.55), rgba(255,255,255,.08))', clipPath: 'polygon(38% 0, 62% 0, 100% 100%, 0 100%)' }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${floorH}px`, background: theme.floor, boxShadow: `inset 0 4px 0 0 rgba(255,255,255,.35), 0 -4px 0 0 ${INK}` }} />
      <Sparkle left={14} top={Math.round(height * 0.18)} d={0.2} />
      <Sparkle left={Math.round(avW * 0.2) + 6} top={Math.round(height * 0.5)} d={1.1} size={9} />
      <span aria-hidden="true" style={{ position: 'absolute', right: '16px', top: `${Math.round(height * 0.28)}px` }}><Sparkle left={0} top={0} d={0.7} /></span>
      <span aria-hidden="true" style={{ position: 'absolute', left: '50%', bottom: `${Math.max(6, floorH - pedH - 6)}px`, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {crown && <span class="lk-bob" style={{ marginBottom: `${-2 * px}px`, position: 'relative', zIndex: 1 }}><Crown px={Math.max(2, px)} /></span>}
        <Avatar look={look} width={avW} height={avH} alive={alive} style={{ display: 'block', marginBottom: `${-3 * px}px`, position: 'relative' }} />
        <Pedestal px={Math.max(2, Math.round(px * 1.1))} />
      </span>
      {children}
    </div>
  );
}
