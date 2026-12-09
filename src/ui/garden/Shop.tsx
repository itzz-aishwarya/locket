import { useState } from 'preact/hooks';
import { CROPS, type CropKey, SHOP_KEYS } from '../../game/crops';
import { DECOR, DECOR_KEYS, type DecorKey } from '../../game/decor';
import { bagCount, bagValue, buyDecor, buySeed, sell, unlockSeed, useGame } from '../../state/game';
import { Coin, Digits } from '../Digits';
import { Packet } from './Dialogs';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;
const R2 = 'var(--ring-2)';

/** A ripe crop icon: a 16×16 art px window of the plant sheet's ready frame, at 2×. */
export const CropIcon = ({ crop, size = 32 }: { crop: CropKey; size?: number }) => {
  const z = size / 16, c = CROPS[crop];
  return <span aria-hidden="true" style={{ width: `${size}px`, height: `${size}px`, flex: 'none', imageRendering: 'pixelated', background: `url(${asset('plants_sheet.png')}) ${-(3 * 24 + 4) * z}px ${-(c.row * 32 + c.fy - 8) * z}px / ${144 * z}px ${352 * z}px no-repeat` }} />;
};

type Tab = 'sell' | 'seeds' | 'decor';

/** Shop (decision 45): Sell · Seeds · Decor. */
export function Shop({ initial, onClose, onCoins, toast }: { initial: Tab; onClose: () => void; onCoins: (n: number) => void; toast: (m: string) => void }) {
  const g = useGame();
  const [tab, setTab] = useState<Tab>(initial);
  const [confirm, setConfirm] = useState<CropKey | DecorKey | null>(null);
  const waiting = bagCount(g);
  const rows = (Object.keys(g.bag) as CropKey[]).filter((k) => (g.bag[k] ?? 0) > 0);

  const doSell = (keys: CropKey[]) => { const n = sell(keys); if (n) onCoins(n); };
  const buy = (k: CropKey) => {
    const c = CROPS[k];
    if (!g.owned[k]) {
      if (g.coins < (c.unlock ?? 0)) return toast('Not enough coins yet · sell some crops first');
      if (confirm !== k) return setConfirm(k);
      if (unlockSeed(k)) { setConfirm(null); onCoins(-(c.unlock ?? 0)); toast(`${c.name} unlocked! Buy a packet to plant them`); }
      return;
    }
    if (!buySeed(k)) return toast('Not enough coins yet · sell some crops first');
    setConfirm(null);
    onCoins(-(c.pack ?? 0));
  };

  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      <div class="lk-pop-in px-panel" role="dialog" aria-label="Shop" style={{ position: 'absolute', left: '84px', top: '26px', width: '676px', height: '340px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src={asset('tool_basket.png')} alt="" style={{ width: '30px', height: '30px', imageRendering: 'pixelated' }} />
          <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Shop</h2>
          <div role="tablist" aria-label="Shop sections" style={{ display: 'flex', gap: '12px', marginLeft: '12px' }}>
            {([['sell', 'Sell'], ['seeds', 'Seeds'], ['decor', 'Decor']] as [Tab, string][]).map(([id, label]) => {
              const on = id === tab;
              return (
                <button key={id} type="button" role="tab" aria-selected={on} onClick={() => { setTab(id); setConfirm(null); }} style={{ height: '36px', display: 'flex', alignItems: 'center', gap: '6px', padding: '0 14px', border: 0, borderRadius: 0, background: on ? 'var(--pink)' : 'var(--cream)', boxShadow: `var(--ring-4), 0 ${on ? 4 : 8}px 0 0 var(--ink)`, fontSize: '16px', lineHeight: '16px', fontWeight: on ? 700 : 500, color: 'var(--ink)', cursor: 'pointer' }}>
                  {label}
                  {id === 'sell' && waiting > 0 && <span style={{ minWidth: '16px', height: '16px', padding: '0 3px', boxSizing: 'border-box', background: 'var(--pink-dark)', boxShadow: R2, color: 'var(--cream)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Digits value={waiting} z={2} /></span>}
                </button>
              );
            })}
          </div>
          <span style={{ flex: '1 1 auto' }} />
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '32px', padding: '0 10px 0 6px', background: '#FFF4D6', boxShadow: R2 }}><Coin size={20} /><Digits value={g.coins} z={3} label={`${g.coins} coins`} /></span>
          <button type="button" aria-label="Close shop" class="px-icon-btn" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 4 4" aria-hidden="true" shape-rendering="crispEdges"><path fill="#5A3A57" d="M0 0h1v1H0zM3 0h1v1H3zM1 1h2v2H1zM0 3h1v1H0zM3 3h1v1H3z" /></svg>
          </button>
        </div>

        {tab === 'sell' && rows.length === 0 && (
          <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', textAlign: 'center' }}>
            <img src={asset('tool_basket.png')} alt="" style={{ width: '60px', height: '60px', imageRendering: 'pixelated', opacity: 0.55 }} />
            <span style={{ fontSize: '16px', lineHeight: '20px', fontWeight: 700 }}>Your basket is empty</span>
            <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>Harvest a ripe plot and the crops land here, ready to sell.</span>
          </div>
        )}
        {tab === 'sell' && rows.length > 0 && (
          <>
            <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', padding: '4px' }}>
              {rows.map((k) => {
                const n = g.bag[k] ?? 0, c = CROPS[k];
                return (
                  <div key={k} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: '12px', height: '48px', padding: '0 8px 0 6px', background: '#FCEFF3', boxShadow: R2 }}>
                    <CropIcon crop={k} />
                    <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '16px', lineHeight: '20px', fontWeight: 700 }}>{c.name}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}><Coin size={12} /><Digits value={c.sell} z={2} /> each</span>
                    </span>
                    <span style={{ width: '48px', display: 'flex', justifyContent: 'flex-end' }}><Digits value={`×${n}`} z={3} /></span>
                    <span style={{ width: '72px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}><Coin size={16} /><Digits value={n * c.sell} z={3} /></span>
                    <button type="button" aria-label={`Sell ${n} ${c.name.toLowerCase()} for ${n * c.sell} coins`} onClick={() => doSell([k])} style={{ height: '32px', padding: '0 12px', border: 0, borderRadius: 0, background: 'var(--cream)', boxShadow: `${R2}, 0 4px 0 0 var(--ink)`, fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink)', cursor: 'pointer' }}>Sell</button>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '0 4px 4px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '16px', lineHeight: '20px', fontWeight: 600, color: 'var(--ink-2)' }}>Basket total <Coin size={16} /><b style={{ color: 'var(--ink)', display: 'inline-flex' }}><Digits value={bagValue(g)} z={3} /></b></span>
              <button type="button" class="px-btn pink" style={{ height: '44px', padding: '0 18px', fontSize: '16px' }} onClick={() => doSell(rows)}>Sell all <Coin size={20} /><Digits value={bagValue(g)} z={3} /></button>
            </div>
          </>
        )}

        {tab === 'seeds' && (
          <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px 12px', padding: '4px 4px 8px' }}>
            <p style={{ gridColumn: '1 / -1', order: -1, margin: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)', textAlign: 'center' }}>One packet plants a whole plot of 9 · “Earns” is what the full plot sells for</p>
            {SHOP_KEYS.map((k) => {
              const c = CROPS[k], own = !!g.owned[k], have = g.seeds[k] ?? 0, sure = confirm === k;
              return (
                <div key={k} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '4px 6px', background: own ? 'var(--cream)' : '#F1E6EE', boxShadow: R2 }}>
                  <span style={{ opacity: own ? 1 : 0.45, display: 'flex' }}><Packet crop={k} /></span>
                  <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700 }}>{c.name}</span>
                  <span aria-label={`A plot of 9 sells for ${c.sell * 9} coins, grows in ${c.time}`} style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>Earns <Coin size={12} /><Digits value={c.sell * 9} z={2} /> · <Digits value={c.time} z={2} /></span>
                  {own && have > 0 && <span aria-label={`You have ${have} packets`} style={{ position: 'absolute', top: '4px', right: '4px', minWidth: '16px', height: '16px', padding: '0 3px', boxSizing: 'border-box', background: 'var(--mint)', boxShadow: R2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Digits value={`×${have}`} z={2} /></span>}
                  <button type="button" onClick={() => buy(k)} aria-label={own ? `Buy a packet of ${c.name.toLowerCase()} seeds for ${c.pack} coins` : `${sure ? 'Tap again to unlock' : 'Unlock'} ${c.name.toLowerCase()} for ${c.unlock} coins`} style={{ width: '100%', height: '26px', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: 0, border: 0, borderRadius: 0, background: !own ? (sure ? 'var(--pink)' : 'var(--lilac)') : '#FFE7A8', boxShadow: `${R2}, 0 4px 0 0 var(--ink)`, fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink)', cursor: 'pointer' }}>
                    {own ? 'Buy' : sure ? 'Sure? Unlock' : 'Unlock'} <Coin size={12} /><Digits value={own ? c.pack ?? 0 : c.unlock ?? 0} z={2} />
                  </button>
                </div>
              );
            })}
            <div aria-label="More seeds coming soon" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '4px 6px', background: '#F1E6EE', boxShadow: R2 }}>
              <span aria-hidden="true" style={{ width: '36px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFFBF6', boxShadow: R2, fontSize: '24px', fontWeight: 700, color: 'var(--ink-2)' }}>?</span>
              <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700 }}>More seeds</span>
              <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>Coming soon</span>
            </div>
          </div>
        )}

        {tab === 'decor' && (
          <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '10px 12px', padding: '4px 4px 8px', alignContent: 'start' }}>
            {DECOR_KEYS.map((k) => {
              const d = DECOR[k], own = g.decor.includes(k), sure = confirm === k;
              const buyIt = () => {
                if (own) return;
                if (g.coins < d.price) return toast('Not enough coins yet · sell some crops first');
                if (!sure) return setConfirm(k);
                if (buyDecor(k)) { setConfirm(null); onCoins(-d.price); toast(`${d.name} added to your garden!`); }
              };
              return (
                <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '6px 6px 8px', background: 'var(--cream)', boxShadow: R2 }}>
                  <DecorIcon k={k} />
                  <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700 }}>{d.name}</span>
                  <button type="button" onClick={buyIt} disabled={own} aria-label={own ? `${d.name}: in your garden` : `${sure ? 'Tap again to buy' : 'Buy'} ${d.name.toLowerCase()} for ${d.price} coins`} style={{ width: '100%', height: '26px', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: 0, border: 0, borderRadius: 0, background: own ? 'var(--mint)' : sure ? 'var(--pink)' : '#FFE7A8', boxShadow: own ? R2 : `${R2}, 0 4px 0 0 var(--ink)`, fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink)', cursor: own ? 'default' : 'pointer' }}>
                    {own ? 'In your garden' : <>{sure ? 'Sure? Buy' : 'Buy'} <Coin size={12} /><Digits value={d.price} z={2} /></>}
                  </button>
                </div>
              );
            })}
            <p style={{ gridColumn: '1 / -1', margin: '4px 0 0', fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)', textAlign: 'center' }}>Each decoration has its own spot in your garden. Friends see them when they visit.</p>
          </div>
        )}
      </div>
    </>
  );
}

/** One decoration from decor.png at 2× (64 × 64). */
const DecorIcon = ({ k }: { k: DecorKey }) => (
  <span aria-hidden="true" style={{ width: '64px', height: '64px', imageRendering: 'pixelated', background: `url(${asset('decor.png')}) ${-DECOR[k].frame * 64}px 0 / ${DECOR_KEYS.length * 64}px 64px no-repeat` }} />
);
