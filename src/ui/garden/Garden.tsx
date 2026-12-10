import { useEffect, useRef, useState } from 'preact/hooks';
import { emit, on } from '../../game/bridge';
import { friendGarden, type Member } from '../../state/cloud';
import { bagCount, type Game, getGame, giftWaiting } from '../../state/game';
import { DoAll, LevelBadge, LevelUp } from './Progress';
import { SeedPicker } from './SeedPicker';
import { GiftDialog, UnlockDialog } from './Dialogs';
import { CoinBurst, CropFlies, type Fly } from './Effects';
import { Leaderboard, LocketOverlay, VisitHud } from './Friends';
import { Hud } from './Hud';
import { Shop } from './Shop';

type ShopTab = 'sell' | 'seeds' | 'decor';
type Panel = 'locket' | 'board' | null;

/** Everything drawn over the garden (a game in the Games tab): top bar, gift, unlock, shop, locket visits,
 *  leaderboard, toasts and animations. Back returns to Locket. */
export function Garden({ onExit }: { onExit: () => void }) {
  const [gift, setGift] = useState(() => giftWaiting(getGame()));
  const [unlock, setUnlock] = useState<number | null>(null);
  const [seedPlot, setSeedPlot] = useState<number | null>(null);
  const [shop, setShop] = useState<ShopTab | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [visiting, setVisiting] = useState<Member | null>(null);
  const [toast, setToast] = useState('');
  const [bursts, setBursts] = useState<{ id: number; amount: number }[]>([]);
  const [flies, setFlies] = useState<Fly[]>([]);
  const [shopBump, setShopBump] = useState(false);
  const ids = useRef(0);
  const toastTimer = useRef(0);

  const say = (m: string) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  };
  const coins = (n: number) => {
    if (n <= 0) return; // spending just counts the counter down
    const id = ++ids.current;
    setBursts((b) => [...b, { id, amount: n }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 2200);
  };

  // Visit a friend (look only) or come home (decision 7/16).
  const go = async (m: Member | null) => {
    setPanel(null);
    if (!m) { setVisiting(null); emit('visit', null); return; }
    const state = await friendGarden(m.user_id);
    const empty: Game = { ...getGame(), unlocked: getGame().unlocked.map((_, i) => i < 2), plots: getGame().plots.map(() => null) };
    setVisiting(m);
    emit('visit', { state: state ?? empty, look: m.look, name: m.name });
    if (!state) say(`${m.name} hasn’t planted anything yet`);
  };

  useEffect(() => {
    const offs = [
      on('toast', say),
      on('unlockAsk', (i) => setUnlock(i)),
      on('openShop', (tab) => setShop(tab)),
      on('pickSeed', (i) => setSeedPlot(i)),
      on('cropFly', (f) => {
        const id = ++ids.current;
        setFlies((fs) => [...fs, { id, ...f, crop: f.crop as Fly['crop'] }]);
        setTimeout(() => { setFlies((fs) => fs.filter((x) => x.id !== id)); setShopBump(true); setTimeout(() => setShopBump(false), 900); }, 1300 + f.delay * 1000);
      }),
    ];
    // The gift pops up the first time you arrive in your garden each day (decision 33).
    const onVisible = () => { if (document.visibilityState === 'visible' && giftWaiting(getGame())) setGift(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { offs.forEach((off) => off()); document.removeEventListener('visibilitychange', onVisible); emit('visit', null); };
  }, []);

  return (
    <div class="screen garden-ui">
      <div class="col" style={{ top: 'var(--top-shift, 0px)', height: 0 }}>
      {visiting ? (
        <VisitHud name={visiting.name} onHome={() => go(null)} onLocket={() => setPanel('locket')} />
      ) : (
        <>
          <Hud shopBump={shopBump} onBack={onExit} onShop={() => setShop(bagCount(getGame()) > 0 ? 'sell' : 'seeds')} onLocket={() => setPanel('locket')} onBoard={() => setPanel('board')} />
          <LevelBadge />
        </>
      )}
      </div>
      <div class="stage-mid">
        {unlock !== null && <UnlockDialog plot={unlock} onClose={() => setUnlock(null)} onUnlocked={() => { setUnlock(null); say('Plot unlocked! 9 new spots to grow'); }} />}
        {seedPlot !== null && <SeedPicker plot={seedPlot} onClose={() => setSeedPlot(null)} toast={say} onShop={() => { setSeedPlot(null); setShop('seeds'); }} />}
        {shop && <Shop initial={shop} onClose={() => setShop(null)} onCoins={coins} toast={say} />}
        {panel === 'locket' && <LocketOverlay here={visiting?.user_id ?? null} onClose={() => setPanel(null)} onPick={go} />}
        {panel === 'board' && <Leaderboard onClose={() => setPanel(null)} />}
        {gift && !visiting && <GiftDialog onClaimed={(n, label) => { setGift(false); if (n > 0) coins(n); else say(`You got ${label}!`); }} />}
      </div>
      <DoAll hidden={!!visiting || !!panel || !!shop || unlock !== null || seedPlot !== null} />
      <LevelUp onCoins={coins} />
      <CropFlies flies={flies} />
      {bursts.map((b) => <CoinBurst key={b.id} amount={b.amount} />)}
      {toast && <div class="px-toast lk-pop-in" role="status" style={{ pointerEvents: 'none' }}>{toast}</div>}
    </div>
  );
}
