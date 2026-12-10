import { useEffect, useRef, useState } from 'preact/hooks';
import { on } from '../../game/bridge';
import { bagCount, useGame } from '../../state/game';
import { Coin, Digits } from '../Digits';
import { arrowLSvg, boardSvg, joyBaseSvg, joyKnobSvg } from '../hud/svgs';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;
const Svg = ({ html }: { html: string }) => <span aria-hidden="true" style={{ display: 'flex', lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: html }} />;

/** Counts up (or down) to the new value with a bump, like the mockup's coin counter (animation plan). */
function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const [bump, setBump] = useState(false);
  const from = useRef(value);
  useEffect(() => {
    if (value === from.current) return;
    const start = from.current, t0 = performance.now(), delay = value > start ? 600 : 0;
    from.current = value;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0 - delay) / 900));
      setShown(Math.round(start + (value - start) * k));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    setBump(true);
    const b = setTimeout(() => setBump(false), 1500);
    return () => { cancelAnimationFrame(raf); clearTimeout(b); };
  }, [value]);
  return { shown, bump };
}

type Props = { busy: boolean; onBack: () => void; onShop: () => void; onLocket: () => void; onBoard: () => void; shopBump: boolean };

/** The garden's top bar (decisions 34/45, portrait in V2): Back to Locket and your coins on the left; Shop, Locket and the
 *  leaderboard on the right. Chat, invite and your profile live in the app around the garden. */
export function Hud({ busy, onBack, onShop, onLocket, onBoard, shopBump }: Props) {
  const g = useGame();
  const coins = useCountUp(g.coins);
  const waiting = bagCount(g);
  return (
    <>
      <button type="button" aria-label="Back to Locket" onClick={onBack} class="lk-in px-icon-btn" style={{ position: 'absolute', left: '12px', top: '50px' }}><Svg html={arrowLSvg} /></button>
      <div class="lk-in px-panel" style={{ position: 'absolute', left: '68px', top: '50px', height: '44px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px 0 8px' }}>
        <span class={coins.bump ? 'lk-bump' : ''} style={{ display: 'inline-flex' }}><Coin size={28} /></span>
        <span class={coins.bump ? 'lk-bump' : ''} style={{ display: 'inline-flex' }}><Digits value={coins.shown} z={4} label={`${g.coins} coins`} /></span>
      </div>
      <div class="lk-in" style={{ position: 'absolute', right: '12px', top: '50px', display: 'flex', gap: '12px' }}>
        <button type="button" class={`px-icon-btn ${shopBump ? 'lk-bump' : ''}`} aria-label={`Shop${waiting ? `, ${waiting} crops ready to sell` : ''}`} onClick={onShop} style={{ background: '#FFE7A8', boxShadow: 'var(--ring-4), var(--block-8), inset 0 4px 0 0 #FFF3CF, inset 0 -4px 0 0 #F2C46B' }}>
          <img src={asset('tool_basket.png')} alt="" style={{ width: '30px', height: '30px', imageRendering: 'pixelated' }} />
          {waiting > 0 && <span class="px-badge"><Digits value={waiting} z={2} /></span>}
        </button>
        <button type="button" class="px-icon-btn" aria-label="Open your locket" onClick={onLocket} style={{ background: 'var(--pink)', boxShadow: 'var(--ring-4), var(--block-8), inset 0 4px 0 0 var(--pink-light), inset 0 -4px 0 0 var(--pink-dark)' }}>
          <img src={asset('icon_locket.png')} alt="" style={{ width: '40px', height: '40px', imageRendering: 'pixelated' }} />
        </button>
        <button type="button" class="px-icon-btn" aria-label="Weekly leaderboard" onClick={onBoard}><Svg html={boardSvg} /></button>
      </div>
      {!busy && <Joystick />}
    </>
  );
}

/** Dynamic thumbstick (decision 59). The game handles the touch (GardenScene); this only draws it.
 *  At rest a faint stick sits bottom-left as a hint; while you drag, it sits under your thumb. */
function Joystick() {
  const [st, setSt] = useState<{ x: number; y: number; kx: number; ky: number } | null>(null);
  useEffect(() => on('stick', setSt), []);
  const x = st ? `${st.x - 48}px` : '24px', y = st ? `${st.y - 48}px` : 'calc(var(--stage-h, 390px) - 118px)'; // at rest: bottom-left
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: x, top: y, width: '96px', height: '96px', opacity: st ? 0.92 : 0.45, pointerEvents: 'none' }}>
      <Svg html={joyBaseSvg} />
      <div style={{ position: 'absolute', left: `${28 + (st?.kx ?? 0)}px`, top: `${28 + (st?.ky ?? 0)}px`, width: '40px', height: '40px' }}>
        <Svg html={joyKnobSvg} />
      </div>
    </div>
  );
}
