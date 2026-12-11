// Making the garden feel rewarding (decision 76): your garden level with its XP bar, "do all" buttons when several
// plots want the same job, and a little celebration (with bonus coins) each time you reach a new level.
import { useEffect, useState } from 'preact/hooks';
import { emit, on } from '../../game/bridge';
import { play } from '../../lib/sound';
import { levelOf, levelStart, onLevelUp, useGame } from '../../state/game';
import { Coin, Digits } from '../Digits';

/** "Lv 3" and how far you are to the next level, under the coins. */
export function LevelBadge() {
  const g = useGame();
  const xp = g.xp ?? 0, level = levelOf(xp);
  const from = levelStart(level), to = levelStart(level + 1);
  const pct = Math.min(100, ((xp - from) / (to - from)) * 100);
  return (
    <div class="lk-in" role="img" aria-label={`Garden level ${level}: ${xp - from} of ${to - from} XP to level ${level + 1}`}
      style={{ position: 'absolute', left: '12px', top: '106px', display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 10px 4px 6px', background: 'var(--cream)', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)', pointerEvents: 'none' }}>
      <span style={{ padding: '0 6px', background: 'var(--lilac-dark)', boxShadow: 'var(--ring-2)', fontSize: '13px', lineHeight: '18px', fontWeight: 700 }}>Lv {level}</span>
      <span style={{ width: '92px', height: '10px', background: 'var(--shade-4)', boxShadow: 'var(--ring-2)' }}><span style={{ display: 'block', width: `${pct}%`, height: '100%', background: '#B9A0E0' }} /></span>
    </div>
  );
}

const JOBS = [['harvest', 'Harvest all'], ['water', 'Water all'], ['bugs', 'Shoo all bugs']] as const;
/** When two or more plots want the same job: one button does them all, one after another. */
export function DoAll({ hidden }: { hidden: boolean }) {
  const [counts, setCounts] = useState({ harvest: 0, water: 0, bugs: 0 });
  useEffect(() => on('careCounts', setCounts), []);
  const jobs = JOBS.filter(([k]) => counts[k] >= 2);
  if (hidden || !jobs.length) return null;
  return (
    <div style={{ position: 'absolute', left: 'var(--col-x, 0px)', width: '390px', top: 'calc(var(--stage-h, 844px) - 96px)', display: 'flex', justifyContent: 'center', gap: '10px', pointerEvents: 'none' }}>
      {jobs.map(([k, label]) => (
        <button key={k} type="button" class="px-btn pink lk-pop-in" onClick={() => emit('careAll', k)} style={{ height: '48px', padding: '0 16px', fontSize: '17px', pointerEvents: 'auto' }}>
          {label} · {counts[k]}
        </button>
      ))}
    </div>
  );
}

/** A new level: a card pops up with the bonus coins, then goes by itself. */
export function LevelUp({ onCoins }: { onCoins: (n: number) => void }) {
  const [shown, setShown] = useState<{ level: number; coins: number } | null>(null);
  useEffect(() => onLevelUp((level, coins) => {
    setShown({ level, coins }); onCoins(coins); play('unlock');
    setTimeout(() => setShown((s) => (s?.level === level ? null : s)), 2800);
  }), []);
  if (!shown) return null;
  return (
    <div class="lk-pop-in" role="status" aria-live="polite" onClick={() => setShown(null)}
      style={{ position: 'absolute', left: 'calc(var(--col-x, 0px) + 45px)', width: '300px', top: 'calc(var(--top-shift, 0px) + 250px)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '18px 16px', boxSizing: 'border-box', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 8px 0 0 var(--ink)', zIndex: 40 }}>
      <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>Your garden grew!</span>
      <b style={{ fontSize: '34px', lineHeight: '38px' }}>Level {shown.level}</b>
      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '16px', fontWeight: 700 }}>+<Coin size={20} /><Digits value={shown.coins} z={3} /></span>
    </div>
  );
}
