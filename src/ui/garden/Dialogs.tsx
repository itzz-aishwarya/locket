import { PLOT_PRICES } from '../../constants';
import { CROPS } from '../../game/crops';
import { claimGift, getGame, giftDays, unlockPlot, useGame } from '../../state/game';
import { Coin, Digits } from '../Digits';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;
const INK = 'var(--ink)';
const ring = (c: string, w: number) => `0 -${w}px 0 0 ${c}, 0 ${w}px 0 0 ${c}, -${w}px 0 0 0 ${c}, ${w}px 0 0 0 ${c}`;

/** A seed packet from packets.png (18×22 art px) at 2×. */
export const Packet = ({ crop, z = 2 }: { crop: keyof typeof CROPS; z?: number }) => (
  <span aria-hidden="true" style={{ width: `${18 * z}px`, height: `${22 * z}px`, background: `url(${asset('packets.png')}) ${-CROPS[crop].row * 18 * z}px 0 / ${198 * z}px ${22 * z}px no-repeat`, imageRendering: 'pixelated', flex: 'none' }} />
);

/** Daily gift (decision 33): a 7-day loop; missing a day never resets you. */
export function GiftDialog({ onClaimed }: { onClaimed: (coins: number, label: string) => void }) {
  const g = useGame();
  const days = giftDays(g.gift.welcomed);
  const today = g.gift.next;
  const first = !g.gift.welcomed;
  return (
    <>
      <div class="lk-dim" />
      <div class="lk-pop-in px-panel" role="dialog" aria-modal="true" aria-labelledby="gift-title" style={{ position: 'absolute', left: '16px', top: '170px', width: '358px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '16px 16px 20px' }}>
        <h2 id="gift-title" style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Daily gift</h2>
        <p style={{ margin: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)', textAlign: 'center' }}>
          {first ? 'Welcome! Your first gift is 1000 coins. A new gift every day, and missing a day never resets you.' : 'A new gift every day. Missing a day never resets you.'}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px 8px', marginTop: '12px' }}>
          {days.map((d, i) => {
            const on = i === today;
            return (
              <div key={i} aria-label={`Day ${i + 1}: ${d.label}${on ? ', ready to claim' : ''}`} style={{ width: '60px', height: '96px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0 8px', background: on ? 'var(--pink)' : 'var(--cream-2)', boxShadow: on ? `${ring(INK, 4)}, 0 8px 0 0 ${INK}` : ring('var(--muted)', 4), opacity: on ? 1 : 0.75 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '16px', fontSize: '12px', lineHeight: '16px', fontWeight: 700 }}>Day <Digits value={i + 1} z={2} /></span>
                {d.icon.kind === 'packet' ? <Packet crop={d.icon.crop!} /> : <img src={asset(d.icon.kind === 'coin' ? 'rw_coin.png' : 'rw_pot.png')} alt="" style={{ width: '40px', height: '40px', imageRendering: 'pixelated' }} />}
                <span style={{ display: 'flex', alignItems: 'center', height: '16px', fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>
                  {/^[0-9×]+$/.test(d.amount) ? <Digits value={d.amount} z={2} /> : d.amount}
                </span>
              </div>
            );
          })}
        </div>
        <button type="button" class="px-btn pink" style={{ marginTop: '20px', width: '220px', height: '44px', fontSize: '20px' }} onClick={() => { const label = days[today].label; onClaimed(claimGift(), label); }}>
          {days[today].icon.kind === 'coin' ? <>Claim <Digits value={days[today].amount} z={4} /> coins</> : 'Claim gift'}
        </button>
      </div>
    </>
  );
}

/** Confirm spending coins on the next plot (decision 36). */
export function UnlockDialog({ plot, onClose, onUnlocked }: { plot: number; onClose: () => void; onUnlocked: (price: number) => void }) {
  const g = useGame();
  const price = PLOT_PRICES[plot];
  const short = price - g.coins;
  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      <div class="lk-pop-in px-panel" role="dialog" aria-modal="true" aria-labelledby="unlock-title" style={{ position: 'absolute', left: '25px', top: '280px', width: '340px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '16px 20px 20px' }}>
        <img src={asset('lock_sign.png')} alt="" style={{ width: '54px', height: '60px', imageRendering: 'pixelated' }} />
        <h2 id="unlock-title" style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Unlock this plot?</h2>
        <p style={{ margin: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)', textAlign: 'center' }}>Clear the weeds and get 9 new spots to grow.</p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '12px', paddingBottom: '8px' }}>
          <button type="button" class="px-btn" style={{ width: '100px', height: '44px', fontSize: '16px' }} onClick={onClose}>Not now</button>
          <button type="button" class="px-btn pink" disabled={short > 0} style={{ width: '176px', height: '44px', fontSize: '16px' }} onClick={() => { if (unlockPlot(plot)) onUnlocked(price); }}>
            <Coin size={20} />
            {short > 0 ? <>Need <Digits value={short} z={3} /> more</> : <>Unlock · <Digits value={price} z={3} /></>}
          </button>
        </div>
      </div>
    </>
  );
}

export const coinsNow = () => getGame().coins;
