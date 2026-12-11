// Quick reactions in the live games (decision 80): a row of four pixel reactions (heart, star, ha ha, flower) to tap, and
// the bubbles that pop up — on every player's screen — next to whoever sent one. The same four as the chat.
import { useEffect, useState } from 'preact/hooks';
import { PixelIcon } from './icons';

export const REACTS: { grid: string[]; colours: Record<string, string>; name: string }[] = [
  { grid: ['.11.11.', '1111111', '1211111', '.11111.', '..111..', '...1...'], colours: { 1: 'var(--pink-dark)', 2: '#FFFFFF' }, name: 'Heart' },
  { grid: ['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'], colours: { 1: '#F2C46B', 2: '#FFFFFF' }, name: 'Star' },
  { grid: ['.11111.', '1111111', '1212121', '1111111', '1233321', '1123211', '.11111.'], colours: { 1: '#FFD86A', 2: 'var(--ink)', 3: 'var(--pink-dark)' }, name: 'Ha ha' },
  { grid: ['..1.1..', '.11111.', '1112111', '.11111.', '..131..', '...3...', '..33...'], colours: { 1: 'var(--pink-mid)', 2: '#FFD86A', 3: '#8ED07A' }, name: 'Flower' },
];
export type Reaction = { id: string; k: number; at: number }; // who, which, when (ms)

export const ReactIcon = ({ k, px = 3 }: { k: number; px?: number }) => <PixelIcon grid={REACTS[k].grid} colours={REACTS[k].colours} px={px} />;

/** The row of four to tap. `compact` fits beside game controls. */
export function ReactionBar({ onReact, compact = false }: { onReact: (k: number) => void; compact?: boolean }) {
  const s = compact ? 36 : 44;
  return (
    <div role="group" aria-label="Quick reactions" style={{ display: 'flex', justifyContent: 'center', gap: compact ? '8px' : '14px' }}>
      {REACTS.map((r, k) => (
        <button key={r.name} type="button" class="px-icon-btn" aria-label={`Send ${r.name}`} onClick={() => onReact(k)}
          style={{ width: `${s + 10}px`, height: `${s}px`, boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)' }}><ReactIcon k={k} px={compact ? 3 : 4} /></button>
      ))}
    </div>
  );
}

/** The newest reaction from `id`, for about 1.6 s after it arrived (null otherwise). */
export function useReaction(latest: Reaction | null | undefined, id: string): Reaction | null {
  const [shown, setShown] = useState<Reaction | null>(null);
  useEffect(() => {
    if (!latest || latest.id !== id || Date.now() - latest.at > 3000) return;
    setShown(latest);
    const t = setTimeout(() => setShown(null), 1600);
    return () => clearTimeout(t);
  }, [latest?.at, latest?.id, id]);
  return shown;
}

/** A reaction bubble floating up beside a player (place it in a `position: relative` parent). */
export function ReactionBubble({ r, left = 0, top = -14 }: { r: Reaction | null; left?: number; top?: number }) {
  if (!r) return null;
  return (
    <span key={r.at} class="lk-react-pop" aria-label={`${REACTS[r.k].name} reaction`} style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, padding: '4px 5px 2px', background: 'var(--cream)', boxShadow: 'var(--ring-2), 0 3px 0 0 var(--ink)', zIndex: 30, pointerEvents: 'none' }}>
      <ReactIcon k={r.k} px={3} />
    </span>
  );
}
