// Color Blast (decision 107, was Blast Run): a run-and-gun with Contra's feel, starring your own avatar with a paint
// blaster, through six places the Gloom has drained of colour; your paint splashes it back. Full screen, landscape,
// like Star Dash and Bounce (shared layout and HUD pieces), with its own scenery and critters.
import { createPortal } from 'preact/compat';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DEFAULT_LOOK } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { measure, useLayout } from '../dash/Game';
import { buildHero } from '../dash/hero';
import { Btn, CREAM, CSS, ICON, INK, PINK, PINK_D, Px, raised } from '../dash/ui';
import { Face } from '../memory/bits';
import { loadScores, type ScoreRow } from '../scores';
import { newRun, parseStage } from './engine';
import { STAGES } from './levels';
import { Play } from './Play';
import { cleared, GAME_ID, loadSave, type Save, total, unlocked } from './progress';
import { applySplats, draw, prerender } from './render';

export const META = { id: 'blast', name: 'Color Blast', tagline: 'Paint the world back from the Gloom · six places', isNew: true };

/** The poster: you in the park, half of it painted back, a gloomling catching your paint. */
export function Poster() {
  const cv = useRef<HTMLCanvasElement>(null);
  const profile = useProfile();
  const hero = useMemo(() => buildHero(profile?.look ?? DEFAULT_LOOK), [profile?.look]);
  useEffect(() => {
    const g = cv.current?.getContext('2d'); if (!g) return;
    const st = parseStage(STAGES[0]), r = newRun(st), sc = prerender(st, hero);
    r.viewW = 175; r.camX = 360; r.clock = 0.5;
    r.p.x = 400; r.p.y = 9 * 16 - 34; r.p.onGround = true; r.p.inv = 0; r.p.aim = [1, 0]; r.p.face = 1;
    r.foes = [{ kind: 'gloomling', x: 470, y: 9 * 16 - 20, vx: -40, vy: 0, hp: 1, dir: -1, t: 0, onGround: true, awake: true, alive: true, cool: 1, y0: 0, duck: 0, flash: 0, paint: 0.5 }];
    r.shots = [0, 1].map((k) => ({ x: 424 + k * 20, y: 127, vx: 250, vy: 0, dmg: 1, beam: false, alive: true, t: 0, c: ['#FF6FA8', '#FFD23F'][k] }));
    // paint the left half back, with splashes trailing into the grey
    applySplats(sc, [...Array(14)].map((_, k) => ({ x: 350 + k * 9 + (k % 3) * 4, y: 60 + (k * 37) % 120, r: 26 - k, c: '' })));
    sc.tint = 0.55;
    const full = document.createElement('canvas'); full.width = 175; full.height = 195;
    draw(full.getContext('2d')!, r, sc, 175, 195);
    g.imageSmoothingEnabled = false; g.drawImage(full, 0, 62, 175, 100, 0, 0, 175, 100);
  }, [hero]);
  return (
    <div role="img" aria-label="Color Blast: your avatar painting colour back into a grey park" style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: '#2A2236' }}>
      <canvas ref={cv} width={175} height={100} style={{ position: 'absolute', left: 0, top: 0, width: '350px', height: '200px', imageRendering: 'pixelated' }} />
    </div>
  );
}

type View = { v: 'menu' } | { v: 'play'; n: number; k: number };

function Blast({ onExit }: { onExit: () => void }) {
  const L = useLayout();
  const [save, setSave] = useState<Save>(loadSave);
  const [view, setView] = useState<View>(() => {
    const lvl = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('level')) : 0;
    return lvl >= 1 && lvl <= STAGES.length ? { v: 'play', n: lvl, k: 0 } : { v: 'menu' };
  });
  const [hint, setHint] = useState(() => measure().rot);
  useEffect(() => { if (!hint) return; const t = setTimeout(() => setHint(false), 3200); return () => clearTimeout(t); }, [hint]);
  const playStage = (n: number) => { play('tap'); setView((v) => ({ v: 'play', n, k: (v.v === 'play' ? v.k : 0) + 1 })); };
  const box = { position: 'absolute', left: 0, top: 0, width: `${L.W}px`, height: `${L.H}px`, overflow: 'hidden', transformOrigin: '0 0', transform: L.rot ? `translateX(${L.winW}px) rotate(90deg)` : 'none', touchAction: 'none' } as const;
  return (
    <>
      <div class="dash" style={{ ...box, background: 'var(--pink-light)' }}>
        <style>{CSS}</style>
        {view.v === 'menu'
          ? <Menu L={L} save={save} onPlay={playStage} onExit={onExit} />
          : <Play key={view.k} L={L} n={view.n} save={save} onSave={setSave} onPlay={playStage} onMenu={() => { play('tap'); setView({ v: 'menu' }); }} />}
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

function Menu({ L, save, onPlay, onExit }: { L: ReturnType<typeof measure>; save: Save; onPlay: (n: number) => void; onExit: () => void }) {
  const { vw, vh, s, pad } = L;
  const [board, setBoard] = useState(false);
  const firstOpen = STAGES.findIndex((_, i) => unlocked(save, i + 1) && !cleared(save, i + 1)) + 1 || STAGES.length;
  const tileW = 116, tileH = 40, gap = 8, cols = 3;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: `${vw}px`, height: `${vh}px`, transform: `scale(${s})`, transformOrigin: '0 0', background: 'linear-gradient(var(--pink-pale), var(--pink-light))' }}>
      <div style={{ position: 'absolute', left: `${pad.l}px`, top: `${pad.t}px`, display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Btn label="Back to Games" onClick={onExit} style={{ width: '16px', height: '16px' }}><Px grid={ICON.back} /></Btn>
        <Px grid={ICON.star} />
        <h1 class="db-t" style={{ margin: 0, fontSize: '16px', lineHeight: '18px' }}>Color Blast</h1>
      </div>
      <div style={{ position: 'absolute', right: `${pad.r}px`, top: `${pad.t}px`, display: 'flex', gap: '8px', alignItems: 'center' }}>
        <span class="db-t" style={{ color: PINK_D }}>Score {total(save)}</span>
        <Btn onClick={() => { play('tap'); setBoard(true); }} style={{ height: '16px', padding: '0 6px' }}><Px grid={ICON.trophy} /><span class="db-t">Board</span></Btn>
      </div>
      <div style={{ position: 'absolute', left: '50%', top: `${Math.max(pad.t + 30, Math.round(vh / 2 - tileH - gap / 2))}px`, transform: 'translateX(-50%)', display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tileW}px)`, gap: `${gap}px` }}>
        {STAGES.map((d, i) => {
          const n = i + 1, open = unlocked(save, n), done = cleared(save, n), here = n === firstOpen;
          return (
            <button key={n} type="button" class="db-btn" disabled={!open} aria-label={`Place ${n}: ${d.name}${done ? `, best ${save.best[n]}` : open ? '' : ', locked'}`} onClick={() => onPlay(n)}
              style={{ width: `${tileW}px`, height: `${tileH}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', padding: 0, background: !open ? 'var(--shade)' : here ? PINK : CREAM, boxShadow: `${raised()}, inset 0 -2px 0 0 ${here ? PINK_D : 'var(--shade)'}`, opacity: open ? 1 : 0.7 }}>
              <span class="db-t" style={{ fontSize: '8px', lineHeight: '10px' }}>{open ? `${n} · ${d.name}` : `${n} · locked`}</span>
              <span class="db-t" style={{ fontSize: '7px', lineHeight: '8px', color: 'var(--ink-2)' }}>{done ? `best ${save.best[n]}` : open ? `boss: ${d.boss}` : ''}</span>
            </button>
          );
        })}
      </div>
      <p class="db-t" style={{ position: 'absolute', left: 0, right: 0, bottom: `${pad.b}px`, margin: 0, textAlign: 'center', color: 'var(--ink-2)', whiteSpace: 'normal' }}>
        Your paint brings the colour back · fill the meter for a Rainbow · paint cans give Spread, Rapid and Beam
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
      <div class="db-in" role="dialog" aria-label="Color Blast board" onClick={(e) => e.stopPropagation()} style={{ width: '170px', display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 12px 12px', background: CREAM, boxShadow: raised(3) }}>
        <h2 class="db-t" style={{ margin: 0, fontSize: '12px', lineHeight: '14px', textAlign: 'center' }}>The circle's board</h2>
        {rows === undefined && <span class="db-t">Loading…</span>}
        {rows === null && <span class="db-t">Can't reach the circle</span>}
        {rows && rows.length === 0 && <span class="db-t" style={{ whiteSpace: 'normal' }}>No one has cleared a place yet</span>}
        {rows && rows.slice(0, 6).map((r, i) => (
          <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '14px', background: r.member.user_id === cloud.me ? 'var(--pink-light)' : 'transparent' }}>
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

export function Game({ onExit }: { onExit: () => void }) {
  const host = useMemo(() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:30'; return d; }, []);
  useEffect(() => { document.body.appendChild(host); return () => host.remove(); }, []);
  return (
    <>
      <div class="screen" style={{ background: 'var(--pink-light)' }} />
      {createPortal(<Blast onExit={onExit} />, host)}
    </>
  );
}
