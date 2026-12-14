// Small shared pieces for Sweet Rally's screens: the pixel icons of the mockups, avatar faces, kart pictures, item icons,
// stat hearts, track thumbnails (a still frame of the real road renderer) and the screen scaffolding.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import type { Look } from '../../avatar/catalog';
import { PixelIcon } from '../../ui/icons';
import { BASE, CREAM, HOT, INK, ITEM_RECTS, ITEMS_SHEET, type ItemSprite, type KartId, TRACKS, type TrackId } from './data';
import { kartPicture, loadItems, loadTrack } from './sprites';
import { makeRenderer, type View } from './render';
import { buildTrack } from './track';

export const R2 = 'var(--ring-2)';
export const RAISED = 'var(--ring-4), 0 6px 0 0 var(--ink)';
export const NOTE = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
export const LABEL = { fontSize: '16px', lineHeight: '20px', fontWeight: 700, color: 'var(--ink-2)' } as const;

export const G = {
  left: ['...XX', '..XXX', '.XXXX', 'XXXXX', '.XXXX', '..XXX', '...XX'],
  right: ['XX...', 'XXX..', 'XXXX.', 'XXXXX', 'XXXX.', 'XXX..', 'XX...'],
  gift: ['XXXXXXX', 'XPPXPPX', 'XXXXXXX', '.XCXCX.', '.XCXCX.', '.XXXXX.'],
  heart: ['.XX.XX.', 'XPPXPPX', 'XPPPPPX', '.XPPPX.', '..XPX..', '...X...'],
  heartEmpty: ['.XX.XX.', 'XCCXCCX', 'XCCCCCX', '.XCCCX.', '..XCX..', '...X...'],
  flag: ['XXXXXX', 'XCPCPX', 'XPCPCX', 'XXXXXX', 'X.....', 'X.....', 'X.....'],
  crown: ['X..X..X', 'XX.X.XX', 'XXXXXXX', 'XYYYYYX', 'XXXXXXX'],
  spark: ['X.X.X', '.XXX.', 'XXXXX', '.XXX.', 'X.X.X'],
  marker: ['XXXXX', '.XXX.', '..X..'],
  pause: ['XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX'],
  star: ['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'],
  trophy: ['XXXXXXX', 'XYYCYYX', '.XYYYX.', '..XYX..', '...X...', '..XXX..', '.XXXXX.'],
};
/** The four quick reactions, as in the chat. */
export const REACTS: [string[], Record<string, string>, string][] = [
  [['.11.11.', '1111111', '1211111', '.11111.', '..111..', '...1...'], { 1: 'var(--pink-dark)', 2: '#FFFFFF' }, 'Heart'],
  [['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'], { 1: '#F2C46B', 2: '#FFFFFF' }, 'Star'],
  [['.11111.', '1111111', '1212121', '1111111', '1233321', '1123211', '.11111.'], { 1: '#FFD86A', 2: INK, 3: 'var(--pink-dark)' }, 'Ha ha'],
  [['..1.1..', '.11111.', '1112111', '.11111.', '..131..', '...3...', '..33...'], { 1: 'var(--pink-mid)', 2: '#FFD86A', 3: '#8ED07A' }, 'Flower'],
];
export const Icon = ({ g, px = 3, c = { X: INK } }: { g: string[]; px?: number; c?: Record<string, string> }) => <PixelIcon grid={g} colours={c} px={px} />;
export const HEART_C = { X: INK, P: HOT, C: CREAM };

export const Stars = ({ n }: { n: number }) => (
  <span role="img" aria-label={`${n} of 3 stars`} style={{ display: 'flex', gap: '4px' }}>
    {[0, 1, 2].map((i) => <PixelIcon key={i} grid={G.star} colours={{ 1: i < n ? '#F2C46B' : 'var(--shade-3)', 2: i < n ? '#FFFFFF' : 'var(--shade-3)' }} px={3} />)}
  </span>
);
export const Hearts = ({ n, label }: { n: number; label: string }) => (
  <span role="img" aria-label={`${label} ${n} of 5`} style={{ display: 'flex', gap: '4px' }}>
    {[0, 1, 2, 3, 4].map((i) => <PixelIcon key={i} grid={i < n ? G.heart : G.heartEmpty} colours={HEART_C} px={2} />)}
  </span>
);

/** An avatar's head-and-shoulders, like the app's profile pictures. */
export const Face = ({ look, size, bg = 'var(--bg)', ring = true }: { look?: Look; size: number; bg?: string; ring?: boolean }) => (
  <span aria-hidden="true" style={{ flex: 'none', display: 'block', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: bg, boxShadow: ring ? R2 : undefined }}>
    {look && <Avatar look={look} width={size} height={size} viewBox="6 3 22 22" />}
  </span>
);

/** An item's icon from the sheet, at 2×. */
export const ItemIcon = ({ name, px = 2 }: { name: ItemSprite; px?: number }) => {
  const [x, y, w, h] = ITEM_RECTS[name];
  return <span aria-hidden="true" style={{ display: 'block', width: `${w * px}px`, height: `${h * px}px`, backgroundImage: `url(${BASE}rally_items.png)`, backgroundSize: `${ITEMS_SHEET[0] * px}px ${ITEMS_SHEET[1] * px}px`, backgroundPosition: `${-x * px}px ${-y * px}px`, imageRendering: 'pixelated' }} />;
};

/** A kart with its driver (the back of this look's head), as an image URL once ready. */
export function useKartPic(kart: KartId, look: Look | undefined, frame = 0) {
  const [url, setUrl] = useState<string | null>(null);
  const key = look ? JSON.stringify(look) : '';
  useEffect(() => {
    let live = true;
    if (!look) { setUrl(null); return; }
    kartPicture(kart, look, frame).then((u) => { if (live) setUrl(u); }, () => {});
    return () => { live = false; };
  }, [kart, key, frame]);
  return url;
}
export const KartPic = ({ kart, look, scale = 2, frame = 0, style }: { kart: KartId; look?: Look; scale?: number; frame?: number; style?: Record<string, string | number> }) => {
  const url = useKartPic(kart, look, frame);
  return <span aria-hidden="true" style={{ display: 'block', width: `${64 * scale}px`, height: `${54 * scale}px`, ...style }}>
    {url && <img src={url} alt="" width={64 * scale} height={54 * scale} style={{ display: 'block', imageRendering: 'pixelated' }} />}
  </span>;
};

/** A still frame of a track (art px view, shown at 2×), as an image URL once the art is in. */
const thumbs = new Map<string, Promise<string>>();
export function trackThumb(track: TrackId, view: View, camD = 160, skyX = 0): Promise<string> {
  const key = `${track}|${view.W}x${view.H}|${camD}|${skyX}`;
  let p = thumbs.get(key);
  if (!p) {
    p = Promise.all([loadTrack(track), loadItems(track)]).then(([art, items]) => {
      const c = document.createElement('canvas');
      c.width = view.W; c.height = view.H;
      const r = makeRenderer(buildTrack(track), art, items, view);
      r.draw(c.getContext('2d')!, { camD, camX: 0, skyX, t: 0, karts: [], me: null, peels: [], boxes: null, time: 0, speedLines: false });
      return c.toDataURL();
    });
    p.catch(() => thumbs.delete(key));
    thumbs.set(key, p);
  }
  return p;
}
export function useTrackThumb(track: TrackId, view: View, camD?: number, skyX?: number) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setUrl(null);
    trackThumb(track, view, camD, skyX).then((u) => { if (live) setUrl(u); }, () => {});
    return () => { live = false; };
  }, [track, view.W, view.H, camD, skyX]);
  return url;
}
export const THUMB_VIEW: View = { W: 60, H: 30, HY: 11, kartY: 30, kartHw: 21 };
export const SKY_X: Record<TrackId, number> = { sakura: 120, macaron: 90, rainbow: 200, starry: 40, pine: 150, harbour: 60, neon: 220, comet: 80 };
export const trackTitle = (t: TrackId) => TRACKS[t].title;

/** The screen scaffolding of a game in the Games tab. */
export const Shell = ({ children, bg = 'var(--bg)' }: { children: ComponentChildren; bg?: string }) => (
  <div class="screen" style={{ background: bg }}>
    <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
      {children}
    </div>
  </div>
);
/** The tiled hearts on the menus' background. */
export const WALLPAPER = {
  backgroundColor: 'var(--bg)',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='52' height='88' shape-rendering='crispEdges'%3E%3Cpath fill='%23F9E3EB' d='M12 10h4v2h-4zM18 10h4v2h-4zM10 12h14v4H10zM12 16h10v2H12zM14 18h6v2h-6zM16 20h2v2h-2zM38 54h4v2h-4zM44 54h4v2h-4zM36 56h14v4H36zM38 60h10v2H38zM40 62h6v2h-6zM42 64h2v2h-2z'/%3E%3C/svg%3E")`,
} as const;
