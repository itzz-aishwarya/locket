// Bounce (decision 105): the Nokia classic, its 11 original levels and exact ball physics (sim.ts), drawn in Locket's
// style: Star Dash's eight worlds for the tiles and skies, your ball in your outfit colour. Full screen, landscape,
// like Star Dash (its layout and HUD pieces are shared). Pass through every hoop to open the exit.
import { createPortal } from 'preact/compat';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DEFAULT_LOOK } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { Face } from '../memory/bits';
import { loadScores, type ScoreRow } from '../scores';
import { loadArt, type World } from '../dash/assets';
import { isBoy } from '../../ui/theme';
import { measure, useLayout } from '../dash/Game';
import { Btn, CREAM, CSS, ICON, INK, PINK, PINK_D, Px, raised } from '../dash/ui';
import { ballArt, hoopHalf } from './art';
import LEVELS from './levels.json';
import { ballColour, levelDef, NAMES, Play, WORLD_OF } from './Play';
import { cleared, GAME_ID, loadSave, type Save, total, unlocked } from './progress';
import { draw, follow, prerender } from './render';
import { createState } from './sim';

export const META = { id: 'bounce', name: 'Bounce', tagline: 'The classic ball game · 11 levels of hoops', isNew: true };

/** The poster: level 1's opening, your ball rolling at the first hoop. */
export function Poster() {
  const cv = useRef<HTMLCanvasElement>(null);
  const profile = useProfile();
  const colour = ballColour((profile?.look ?? DEFAULT_LOOK).outfit.color);
  useEffect(() => {
    let live = true;
    const world: World = isBoy() ? 'sky' : 'candy'; // the poster follows the avatar's palette, like the other games'
    loadArt(world).then((art) => {
      const g = cv.current?.getContext('2d'); if (!g || !live) return;
      const s = createState(levelDef(1));
      s.ball.x = 8 * 12; s.ball.y = 5 * 12 + 6; s.ball.vx = 20;
      const cam = { x: 0, y: 0 }, tw = { bx: s.ball.x, by: s.ball.y, hz: [] };
      follow(cam, s, tw, 175, 100, true);
      cam.x = 40; cam.y = Math.max(0, s.level.height * 16 - 100);
      draw(g, s, { art, world, still: prerender(s.tiles, art), colour }, 175, 100, cam, tw, 0);
    }).catch(() => { /* offline: the plain sky shows */ });
    return () => { live = false; };
  }, [colour]);
  return (
    <div role="img" aria-label="Bounce: your ball rolling towards a golden hoop" style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: 'var(--pink-light)' }}>
      <canvas ref={cv} width={175} height={100} style={{ position: 'absolute', left: 0, top: 0, width: '350px', height: '200px', imageRendering: 'pixelated' }} />
    </div>
  );
}

type View = { v: 'menu' } | { v: 'play'; n: number; k: number };

function Bounce({ onExit }: { onExit: () => void }) {
  const L = useLayout();
  const [save, setSave] = useState<Save>(loadSave);
  const [view, setView] = useState<View>(() => {
    const lvl = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('level')) : 0;
    return lvl >= 1 && lvl <= LEVELS.length ? { v: 'play', n: lvl, k: 0 } : { v: 'menu' };
  });
  const [hint, setHint] = useState(() => measure().rot);
  useEffect(() => { if (!hint) return; const t = setTimeout(() => setHint(false), 3200); return () => clearTimeout(t); }, [hint]);
  const playLevel = (n: number) => { play('tap'); setView((v) => ({ v: 'play', n, k: (v.v === 'play' ? v.k : 0) + 1 })); };
  const box = { position: 'absolute', left: 0, top: 0, width: `${L.W}px`, height: `${L.H}px`, overflow: 'hidden', transformOrigin: '0 0', transform: L.rot ? `translateX(${L.winW}px) rotate(90deg)` : 'none', touchAction: 'none' } as const;
  return (
    <>
      <div class="dash" style={{ ...box, background: 'var(--pink-light)' }}>
        <style>{CSS}</style>
        {view.v === 'menu'
          ? <Menu L={L} save={save} onPlay={playLevel} onExit={onExit} />
          : <Play key={view.k} L={L} n={view.n} save={save} onSave={setSave} onPlay={playLevel} onMenu={() => { play('tap'); setView({ v: 'menu' }); }} />}
      </div>
      {hint && (
        <div class="dash" style={{ pointerEvents: 'none', position: 'absolute', left: 0, top: 0, width: `${L.winW}px`, height: `${L.winH}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(90,58,87,.35)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 18px 16px', background: 'var(--cream)', boxShadow: `0 -4px 0 0 ${INK}, 0 4px 0 0 ${INK}, -4px 0 0 0 ${INK}, 4px 0 0 0 ${INK}, 0 10px 0 0 ${INK}`, fontSize: '20px', lineHeight: '24px', fontWeight: 700, color: INK }}>
            <i aria-hidden="true" style={{ fontSize: '30px' }}>↻</i>Turn your phone sideways
          </div>
        </div>
      )}
    </>
  );
}

/** The level picker: eleven tiles, each opening once the one before is cleared; the circle's board. */
function Menu({ L, save, onPlay, onExit }: { L: ReturnType<typeof measure>; save: Save; onPlay: (n: number) => void; onExit: () => void }) {
  const { vw, vh, s, pad } = L;
  const profile = useProfile();
  const colour = ballColour((profile?.look ?? DEFAULT_LOOK).outfit.color);
  const [board, setBoard] = useState(false);
  const ball = useMemo(() => ballArt(21, colour, 0, false).toDataURL(), [colour]);
  const hoop = useMemo(() => { const c = document.createElement('canvas'); c.width = 16; c.height = 32; const g = c.getContext('2d')!; g.drawImage(hoopHalf(true, true, false, false), 0, 0); g.drawImage(hoopHalf(true, true, false, true), 0, 0); return c.toDataURL(); }, []);
  const firstOpen = LEVELS.findIndex((_, i) => unlocked(save, i + 1) && !cleared(save, i + 1)) + 1 || LEVELS.length;
  const tileW = 52, tileH = 40, gap = 8, cols = 6;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: `${vw}px`, height: `${vh}px`, transform: `scale(${s})`, transformOrigin: '0 0', background: 'linear-gradient(var(--pink-pale), var(--pink-light))' }}>
      <div style={{ position: 'absolute', left: `${pad.l}px`, top: `${pad.t}px`, display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Btn label="Back to Games" onClick={onExit} style={{ width: '16px', height: '16px' }}><Px grid={ICON.back} /></Btn>
        <img src={ball} alt="" style={{ width: '21px', height: '21px', imageRendering: 'pixelated' }} />
        <h1 class="db-t" style={{ margin: 0, fontSize: '16px', lineHeight: '18px' }}>Bounce</h1>
      </div>
      <div style={{ position: 'absolute', right: `${pad.r}px`, top: `${pad.t}px`, display: 'flex', gap: '8px', alignItems: 'center' }}>
        <span class="db-t" style={{ color: PINK_D }}>Score {total(save)}</span>
        <Btn onClick={() => { play('tap'); setBoard(true); }} style={{ height: '16px', padding: '0 6px' }}><Px grid={ICON.trophy} /><span class="db-t">Board</span></Btn>
      </div>
      <div style={{ position: 'absolute', left: '50%', top: `${Math.max(pad.t + 30, Math.round(vh / 2 - tileH - gap / 2))}px`, transform: 'translateX(-50%)', display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tileW}px)`, gap: `${gap}px` }}>
        {LEVELS.map((_, i) => {
          const n = i + 1, open = unlocked(save, n), done = cleared(save, n), here = n === firstOpen;
          return (
            <button key={n} type="button" class="db-btn" disabled={!open} aria-label={`Level ${n}: ${NAMES[i]}${done ? `, best ${save.best[n]}` : open ? '' : ', locked'}`} onClick={() => onPlay(n)}
              style={{ width: `${tileW}px`, height: `${tileH}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', padding: 0,
                background: !open ? 'var(--shade)' : here ? PINK : CREAM, boxShadow: `${raised()}, inset 0 -2px 0 0 ${here ? PINK_D : 'var(--shade)'}`, opacity: open ? 1 : 0.7, position: 'relative' }}>
              <span class="db-t" style={{ fontSize: '14px', lineHeight: '14px' }}>{open ? n : '·'}</span>
              <span class="db-t" style={{ fontSize: '7px', lineHeight: '8px', color: 'var(--ink-2)' }}>{done ? save.best[n] : open ? WORLD_OF[i] : 'locked'}</span>
              {done && <img src={hoop} alt="" style={{ position: 'absolute', right: '2px', top: '2px', width: '6px', height: '12px', imageRendering: 'pixelated' }} />}
            </button>
          );
        })}
      </div>
      <p class="db-t" style={{ position: 'absolute', left: 0, right: 0, bottom: `${pad.b}px`, margin: 0, textAlign: 'center', color: 'var(--ink-2)', whiteSpace: 'normal' }}>
        Through every hoop to open the door · pumps make you big · pins make you small
      </p>
      {board && <Board onClose={() => setBoard(false)} />}
    </div>
  );
}

function Board({ onClose }: { onClose: () => void }) {
  const cloud = useCloud();
  const [rows, setRows] = useState<ScoreRow[] | null | undefined>(undefined);
  useEffect(() => { let live = true; loadScores(GAME_ID, 'all').then((r) => { if (live) setRows(r); }, () => { if (live) setRows(null); }); return () => { live = false; }; }, []);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(90,58,87,.45)' }} onClick={onClose}>
      <div class="db-in" role="dialog" aria-label="Bounce board" onClick={(e) => e.stopPropagation()} style={{ width: '170px', display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 12px 12px', background: CREAM, boxShadow: raised(3) }}>
        <h2 class="db-t" style={{ margin: 0, fontSize: '12px', lineHeight: '14px', textAlign: 'center' }}>The circle's board</h2>
        {rows === undefined && <span class="db-t">Loading…</span>}
        {rows === null && <span class="db-t">Can't reach the circle</span>}
        {rows && rows.length === 0 && <span class="db-t" style={{ whiteSpace: 'normal' }}>No one has cleared a level yet</span>}
        {rows && rows.slice(0, 6).map((r, i) => (
          <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '14px', background: r.member.user_id === cloud.me ? '#FFE3EC' : 'transparent' }}>
            <span class="db-t" style={{ width: '10px' }}>{i + 1}</span><Face look={r.member.look} size={12} />
            <span class="db-t" style={{ flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.member.user_id === cloud.me ? 'You' : r.member.name}</span>
            <span class="db-t" style={{ color: PINK_D }}>{r.score}</span>
          </div>
        ))}
        <Btn pink onClick={onClose} style={{ height: '16px', width: '100%', background: PINK }}><span class="db-t">Close</span></Btn>
      </div>
    </div>
  );
}

/** The game, full screen; it draws itself in a layer over the whole page (like Star Dash). */
export function Game({ onExit }: { onExit: () => void }) {
  const host = useMemo(() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:30'; return d; }, []);
  useEffect(() => { document.body.appendChild(host); return () => host.remove(); }, []);
  return (
    <>
      <div class="screen" style={{ background: 'var(--pink-light)' }} />
      {createPortal(<Bounce onExit={onExit} />, host)}
    </>
  );
}
