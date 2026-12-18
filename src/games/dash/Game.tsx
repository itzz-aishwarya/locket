// Petal Dash, full screen and always landscape. The game lives in its own layer on top of the page (outside the app's
// scaled portrait layer): when the window is portrait it is drawn turned 90° (hold the phone sideways, top to the
// left — the same turn as orientation.ts), otherwise as is. Inside, everything is in art px scaled to fit
// (422 × 195 art px at 2× on a phone; wider screens see more level, taller ones get more sky).
import { createPortal } from 'preact/compat';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { viewSize } from '../../orientation';
import { play } from '../../lib/sound';
import { LEVELS } from './levels';
import { MapScreen } from './MapScreen';
import { Play } from './Play';
import { loadSave, type Save } from './progress';
import { CSS, INK } from './ui';

export type Layout = {
  W: number; H: number; rot: boolean; winW: number; winH: number; // the landscape box in CSS px, turned or not
  s: number; vw: number; vh: number; // scale (CSS px per art px) and the view in art px
  pad: { l: number; r: number; t: number; b: number }; // safe padding in art px
};

let probe: HTMLDivElement | null = null;
function insets() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}

export function measure(): Layout {
  const { w, h } = viewSize();
  const rot = h > w;
  const W = rot ? h : w, H = rot ? w : h;
  let s = W / H >= 422 / 195 ? H / 195 : W / 422;
  if (s >= 2 && s - Math.floor(s) < 0.1) s = Math.floor(s); // whole pixels when it's close
  const vw = Math.ceil(W / s), vh = Math.ceil(H / s);
  const i = insets();
  // the landscape box's edges: turned, its left is the phone's top (the notch) and its right the phone's bottom
  const e = rot ? { l: i.t, r: i.b, t: i.r, b: i.l } : i;
  const pad = {
    l: Math.round(Math.max(24, e.l + 8) / s), r: Math.round(Math.max(24, e.r + 8) / s),
    t: Math.round(Math.max(12, e.t + 6) / s), b: Math.round(Math.max(16, e.b + 8) / s),
  };
  return { W, H, rot, winW: w, winH: h, s, vw, vh, pad };
}

export function useLayout() {
  const [L, setL] = useState(measure);
  useEffect(() => {
    let t = 0;
    const on = () => { setL(measure()); clearTimeout(t); t = window.setTimeout(() => setL(measure()), 350); };
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); clearTimeout(t); };
  }, []);
  return L;
}

type View = { v: 'map' } | { v: 'play'; idx: number; n: number };

function Dash({ onExit }: { onExit: () => void }) {
  const L = useLayout();
  const [save, setSave] = useState<Save>(loadSave);
  const [view, setView] = useState<View>(() => {
    // development: ?screen=mini&id=dash&level=candy-2 opens a level straight away
    const lvl = import.meta.env.DEV ? new URLSearchParams(location.search).get('level') : null;
    const idx = lvl ? LEVELS.findIndex((l) => l.id === lvl) : -1;
    return idx >= 0 ? { v: 'play', idx, n: 0 } : { v: 'map' };
  });
  const [hint, setHint] = useState(() => measure().rot);
  useEffect(() => { if (!hint) return; const t = setTimeout(() => setHint(false), 3200); return () => clearTimeout(t); }, [hint]);

  const playLevel = (idx: number) => { play('tap'); setView((v) => ({ v: 'play', idx, n: (v.v === 'play' ? v.n : 0) + 1 })); };
  const box = { position: 'absolute', left: 0, top: 0, width: `${L.W}px`, height: `${L.H}px`, overflow: 'hidden', transformOrigin: '0 0', transform: L.rot ? `translateX(${L.winW}px) rotate(90deg)` : 'none', touchAction: 'none' } as const;
  return (
    <>
      <div class="dash" style={{ ...box, background: '#C7E3F7' }}>
        <style>{CSS}</style>
        {view.v === 'map'
          ? <MapScreen L={L} save={save} onPlay={playLevel} onExit={onExit} />
          : <Play key={view.n} L={L} idx={view.idx} save={save} onSave={setSave} onPlay={playLevel} onMap={() => { play('tap'); setView({ v: 'map' }); }} onExit={onExit} />}
      </div>
      {hint && (
        // upright (not turned), so it reads while you still hold the phone upright
        <div class="dash dash-hint" style={{ pointerEvents: 'none', position: 'absolute', left: 0, top: 0, width: `${L.winW}px`, height: `${L.winH}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(90,58,87,.35)', touchAction: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 18px 16px', background: 'var(--cream)', boxShadow: `0 -4px 0 0 ${INK}, 0 4px 0 0 ${INK}, -4px 0 0 0 ${INK}, 4px 0 0 0 ${INK}, 0 10px 0 0 ${INK}`, fontSize: '20px', lineHeight: '24px', fontWeight: 700, color: INK }}>
            <i aria-hidden="true" style={{ fontSize: '30px' }}>↻</i>Turn your phone sideways
          </div>
        </div>
      )}
    </>
  );
}

/** The game, full screen; it draws itself in a layer over the whole page. */
export function Game({ onExit }: { onExit: () => void }) {
  const host = useMemo(() => {
    const d = document.createElement('div');
    d.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:30';
    return d;
  }, []);
  useEffect(() => { document.body.appendChild(host); return () => host.remove(); }, []);
  return (
    <>
      <div class="screen" style={{ background: '#C7E3F7' }} />
      {createPortal(<Dash onExit={onExit} />, host)}
    </>
  );
}
