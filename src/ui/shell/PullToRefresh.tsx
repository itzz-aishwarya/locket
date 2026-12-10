// Pull to refresh (the app has no browser reload button on a Home Screen phone): pull down from the top of a home
// screen and let go. Locket saves your garden, then reloads: the newest version of the app and fresh data.
import { useRef, useState } from 'preact/hooks';
import { pushGarden } from '../../state/cloud';

const PULL = 80; // screen px to pull before it refreshes

/** Wraps a home screen. `enabled` is off where pulling down should scroll instead (an open conversation). */
export function PullToRefresh({ enabled = true, children }: { enabled?: boolean; children: preact.ComponentChildren }) {
  const start = useRef<number | null>(null);
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);

  // Only from the top: if the touch began inside something scrolled down, it is a scroll, not a refresh.
  const atTop = (el: EventTarget | null) => {
    for (let n = el as HTMLElement | null; n; n = n.parentElement) if (n.scrollTop > 0) return false;
    return true;
  };
  const onStart = (e: TouchEvent) => { start.current = enabled && !busy && atTop(e.target) ? e.touches[0].clientY : null; };
  const onMove = (e: TouchEvent) => { if (start.current !== null) setPull(Math.max(0, e.touches[0].clientY - start.current)); };
  const onEnd = async () => {
    const go = start.current !== null && pull >= PULL;
    start.current = null;
    if (!go) { setPull(0); return; }
    setBusy(true);
    try { await Promise.race([pushGarden(), new Promise((r) => setTimeout(r, 2500))]); } finally { location.reload(); }
  };

  const shown = busy ? 1 : Math.min(1, pull / PULL);
  const label = busy ? 'Refreshing…' : pull >= PULL ? 'Release to refresh' : 'Pull to refresh';
  return (
    <div onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={() => { start.current = null; setPull(0); }} style={{ position: 'absolute', inset: 0 }}>
      {children}
      {(pull > 6 || busy) && (
        <div role="status" aria-live="polite" style={{ position: 'absolute', left: 'calc(var(--col-x, 0px) + 95px)', top: `calc(var(--top-shift, 0px) + ${8 + shown * 56}px)`, width: '200px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--cream)', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)', opacity: Math.max(0.3, shown), fontSize: '14px', fontWeight: 700, color: 'var(--ink)', zIndex: 50, pointerEvents: 'none' }}>
          <span aria-hidden="true" style={{ display: 'flex', gap: '4px' }}>
            {[0, 1, 2].map((i) => <span key={i} class={busy ? 'lk-dot' : ''} style={{ width: '6px', height: '6px', background: shown >= (i + 1) / 3 || busy ? 'var(--pink-dark)' : '#E2D2DF', animationDelay: `${i * 0.2}s` }} />)}
          </span>
          {label}
        </div>
      )}
    </div>
  );
}
