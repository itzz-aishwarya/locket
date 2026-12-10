import { Coin } from '../Digits';
import { CropIcon } from './Shop';
import type { CropKey } from '../../game/crops';

// Coin counter and Shop button positions in the column (see Hud.tsx); moved to screen space with the column's
// offset and the safe-area shift at the top.
const shiftOf = () => {
  const css = getComputedStyle(document.documentElement);
  return { x: parseFloat(css.getPropertyValue('--col-x')) || 0, y: parseFloat(css.getPropertyValue('--top-shift')) || 0 };
};
const at = (p: { x: number; y: number }) => { const s = shiftOf(); return { x: p.x + s.x, y: p.y + s.y }; };
const COIN = { x: 74, y: 58 };
const SHOP = { x: 226, y: 56 };

/** A burst of pixel coins arcing into the coin counter, plus a floating "+amount" (animation plan). */
export function CoinBurst({ amount, from: from0 = { x: 195, y: 420 } }: { amount: number; from?: { x: number; y: number } }) {
  const coinT = at(COIN), from = at(from0);
  const n = Math.min(8, Math.max(3, Math.round(Math.log10(Math.max(10, amount)) * 2.5)));
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {Array.from({ length: n }, (_, i) => {
        const x = from.x + ((i * 37) % 60) - 30, y = from.y + ((i * 23) % 30) - 15, d = `${(i * 0.08).toFixed(2)}s`;
        return (
          <div key={i} class="lk-flyx" style={{ left: `${x}px`, top: `${y}px`, '--d': d, '--tx': `${coinT.x - x}px` }}>
            <div class="lk-flyy" style={{ '--d': d, '--ty': `${coinT.y - y}px` }}><Coin size={28} /></div>
          </div>
        );
      })}
      <span class="lk-plus on-scene-ink" style={{ position: 'absolute', left: `${coinT.x + 76}px`, top: `${coinT.y + 46}px`, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>+{amount}</span>
    </div>
  );
}

export type Fly = { id: number; x: number; y: number; crop: CropKey; delay: number };

/** Picked crops pop up with "+1" and fly into the Shop button (decision 41/45). */
export function CropFlies({ flies }: { flies: Fly[] }) {
  const shopT = at(SHOP);
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {flies.map((f) => (
        <div key={f.id} style={{ position: 'absolute', left: `${f.x}px`, top: `${f.y}px`, width: '32px', height: '32px' }}>
          <div class="lk-hpop" style={{ '--d': `${f.delay}s` }}>
            <div class="lk-hx" style={{ '--f': `${f.delay + 0.38}s`, '--tx': `${shopT.x - f.x}px` }}>
              <div class="lk-hy" style={{ '--f': `${f.delay + 0.38}s`, '--ty': `${shopT.y - (f.y - 10)}px` }}><CropIcon crop={f.crop} /></div>
            </div>
            <span class="lk-hplus on-scene-ink" style={{ position: 'absolute', left: '26px', top: '-12px', '--d': `${f.delay}s`, fontSize: '16px', lineHeight: '20px', fontWeight: 700, color: '#C8607E' }}>+1</span>
          </div>
        </div>
      ))}
    </div>
  );
}
