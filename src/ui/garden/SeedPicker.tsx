// Choosing what to plant on an empty plot: every seed you own, with how many, how long it grows and what a full plot
// sells for. (Up to 3 packets float over the plot in the garden; with more kinds this sheet shows them all.)
import { CROP_KEYS, CROPS } from '../../game/crops';
import { plant, useGame } from '../../state/game';
import { Coin, Digits } from '../Digits';
import { Packet } from './Dialogs';

export function SeedPicker({ plot, onClose, toast, onShop }: { plot: number; onClose: () => void; toast: (m: string) => void; onShop: () => void }) {
  const g = useGame();
  const owned = CROP_KEYS.filter((k) => (g.seeds[k] ?? 0) > 0);
  const pick = (k: (typeof owned)[number]) => {
    if (plant(plot, k)) toast(`${CROPS[k].name} planted · they’ll ask when they need you`);
    onClose();
  };
  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      <div class="lk-sheet lk-pop-in" role="dialog" aria-label="Choose a seed to plant">
        <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>What will you plant?</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px', maxHeight: '420px', overflowY: 'auto', padding: '4px' }}>
          {owned.map((k) => {
            const c = CROPS[k];
            return (
              <button key={k} type="button" class="px-btn" onClick={() => pick(k)} aria-label={`Plant ${c.name}: ${g.seeds[k]} packets, grows in ${c.time}`}
                style={{ height: '64px', justifyContent: 'flex-start', gap: '12px', padding: '0 12px' }}>
                <Packet crop={k} />
                <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}>
                  <b style={{ fontSize: '16px', lineHeight: '20px' }}>{c.name} <span style={{ color: 'var(--ink-2)' }}>×{g.seeds[k]}</span></b>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)' }}>
                    Grows in {c.time} · plot sells for <Coin /><Digits value={c.sell * 9} z={2} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
          <button type="button" class="px-btn" onClick={onShop} style={{ flex: '1 1 0', height: '44px', fontSize: '16px' }}>Buy seeds</button>
          <button type="button" class="px-btn" onClick={onClose} style={{ flex: '1 1 0', height: '44px', fontSize: '16px' }}>Cancel</button>
        </div>
      </div>
    </>
  );
}
