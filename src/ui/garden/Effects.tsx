import { Coin } from '../Digits';
import { CropIcon } from './Shop';
import type { CropKey } from '../../game/crops';

// Coin counter and Shop button positions on the 390×844 stage (see Hud.tsx).
const COIN_TARGET = { x: 74, y: 58 };
const SHOP_TARGET = { x: 226, y: 56 };

/** A burst of pixel coins arcing into the coin counter, plus a floating "+amount" (animation plan). */
export function CoinBurst({ amount, from = { x: 195, y: 420 } }: { amount: number; from?: { x: number; y: number } }) {
  const n = Math.min(8, Math.max(3, Math.round(Math.log10(Math.max(10, amount)) * 2.5)));
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {Array.from({ length: n }, (_, i) => {
        const x = from.x + ((i * 37) % 60) - 30, y = from.y + ((i * 23) % 30) - 15, d = `${(i * 0.08).toFixed(2)}s`;
        return (
          <div key={i} class="lk-flyx" style={{ left: `${x}px`, top: `${y}px`, '--d': d, '--tx': `${COIN_TARGET.x - x}px` }}>
            <div class="lk-flyy" style={{ '--d': d, '--ty': `${COIN_TARGET.y - y}px` }}><Coin size={28} /></div>
          </div>
        );
      })}
      <span class="lk-plus on-scene-ink" style={{ position: 'absolute', left: '150px', top: '104px', fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>+{amount}</span>
    </div>
  );
}

export type Fly = { id: number; x: number; y: number; crop: CropKey; delay: number };

/** Picked crops pop up with "+1" and fly into the Shop button (decision 41/45). */
export function CropFlies({ flies }: { flies: Fly[] }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {flies.map((f) => (
        <div key={f.id} style={{ position: 'absolute', left: `${f.x}px`, top: `${f.y}px`, width: '32px', height: '32px' }}>
          <div class="lk-hpop" style={{ '--d': `${f.delay}s` }}>
            <div class="lk-hx" style={{ '--f': `${f.delay + 0.38}s`, '--tx': `${SHOP_TARGET.x - f.x}px` }}>
              <div class="lk-hy" style={{ '--f': `${f.delay + 0.38}s`, '--ty': `${SHOP_TARGET.y - (f.y - 10)}px` }}><CropIcon crop={f.crop} /></div>
            </div>
            <span class="lk-hplus on-scene-ink" style={{ position: 'absolute', left: '26px', top: '-12px', '--d': `${f.delay}s`, fontSize: '16px', lineHeight: '20px', fontWeight: 700, color: '#C8607E' }}>+1</span>
          </div>
        </div>
      ))}
    </div>
  );
}
