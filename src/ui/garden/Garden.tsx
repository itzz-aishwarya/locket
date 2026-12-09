import { useEffect, useRef, useState } from 'preact/hooks';
import { on } from '../../game/bridge';
import { getGame, giftWaiting } from '../../state/game';
import { GiftDialog, UnlockDialog } from './Dialogs';
import { CoinBurst, CropFlies, type Fly } from './Effects';
import { Hud } from './Hud';
import { Shop } from './Shop';

type ShopTab = 'sell' | 'seeds' | 'decor';

/** Everything drawn over your garden: top bar, joystick, daily gift, unlock, shop, toasts and animations. */
export function Garden({ onEditLook }: { onEditLook: () => void }) {
  const [gift, setGift] = useState(() => giftWaiting(getGame()));
  const [unlock, setUnlock] = useState<number | null>(null);
  const [shop, setShop] = useState<ShopTab | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [bursts, setBursts] = useState<{ id: number; amount: number }[]>([]);
  const [flies, setFlies] = useState<Fly[]>([]);
  const [shopBump, setShopBump] = useState(false);
  const ids = useRef(0);

  const say = (m: string) => {
    setToast(m);
    clearTimeout((say as unknown as { t?: number }).t);
    (say as unknown as { t?: number }).t = window.setTimeout(() => setToast(''), 2600);
  };
  const coins = (n: number) => {
    if (n <= 0) return; // spending just counts the counter down
    const id = ++ids.current;
    setBursts((b) => [...b, { id, amount: n }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 2200);
  };

  useEffect(() => {
    const offs = [
      on('toast', say),
      on('unlockAsk', (i) => setUnlock(i)),
      on('openShop', (tab) => setShop(tab)),
      on('busy', setBusy),
      on('cropFly', (f) => {
        const id = ++ids.current;
        setFlies((fs) => [...fs, { id, ...f, crop: f.crop as Fly['crop'] }]);
        setTimeout(() => { setFlies((fs) => fs.filter((x) => x.id !== id)); setShopBump(true); setTimeout(() => setShopBump(false), 900); }, 1300 + f.delay * 1000);
      }),
    ];
    // The gift pops up the first time you arrive in your garden each day (decision 33).
    const onVisible = () => { if (document.visibilityState === 'visible' && giftWaiting(getGame())) setGift(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { offs.forEach((off) => off()); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  return (
    <div class="screen garden-ui">
      <Hud busy={busy} shopBump={shopBump} onProfile={onEditLook} onShop={() => setShop('sell')} soon={(what) => say(`${what} arrive${what.endsWith('s') ? '' : 's'} with your friends in the next update`)} />
      {unlock !== null && <UnlockDialog plot={unlock} onClose={() => setUnlock(null)} onUnlocked={() => { setUnlock(null); say('Plot unlocked! 9 new spots to grow'); }} />}
      {shop && <Shop initial={shop} onClose={() => setShop(null)} onCoins={coins} toast={say} />}
      {gift && <GiftDialog onClaimed={(n, label) => { setGift(false); if (n > 0) coins(n); else say(`You got ${label}!`); }} />}
      <CropFlies flies={flies} />
      {bursts.map((b) => <CoinBurst key={b.id} amount={b.amount} />)}
      {toast && <div class="px-toast lk-pop-in" role="status" style={{ pointerEvents: 'none' }}>{toast}</div>}
    </div>
  );
}
