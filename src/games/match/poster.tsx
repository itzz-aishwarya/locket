// Pastel Match's poster on its Games card, alive: a little board of sweets on the right; a heart candy slides down
// into a row of hearts, the three pop with sparkles and "+30", the sweets above drop and new ones fall in, and you
// (your own avatar) hop for joy. Then the board quietly resets and it plays again. With reduced motion it stays still.
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { useProfile } from '../../state/profile';
import { Sparkle, Sweet } from './art';
import { isBoy } from '../../ui/theme';

const LOOP = 4800, S = 36; // ms; a cell is a 12-px sweet at 3×
const BX = 156, BY = 50, PADB = 4; // the board panel (it runs off the bottom edge)
// the starting board (5 × 4); swapping (3,1) and (3,2) makes the hearts at (1..3, 2)
const START = [
  [0, 2, 4, 1, 5],
  [3, 5, 0, 1, 4],
  [2, 1, 1, 4, 3],
  [0, 4, 5, 3, 2],
];
const NEW = [{ id: 20, k: 0, x: 1 }, { id: 21, k: 3, x: 2 }, { id: 22, k: 5, x: 3 }];
const POPPED = new Set([11, 12, 8]);
const SWAP = [700, 950], POP = [950, 1250], FALL = [1300, 1650], RESET = [4300, 4800];

const prog = (t: number, [a, b]: number[], steps = 4) => Math.floor(Math.min(1, Math.max(0, (t - a) / (b - a))) * steps) / steps;

type Spr = { id: number; k: number; x: number; y: number; o: number; s: number };
/** Where every sweet is at time t. */
function frame(t: number): Spr[] {
  const sw = prog(t, SWAP, 3), pop = prog(t, POP, 5), fall = prog(t, FALL, 5);
  const reset = prog(t, RESET, 6);
  const out: Spr[] = [];
  START.forEach((row, y0) => row.forEach((k, x) => {
    const id = y0 * 5 + x;
    let y = y0;
    if (id === 8) y = 1 + sw; // the heart slides down…
    if (id === 13) y = 2 - sw; // …and the star up
    const above = x >= 1 && x <= 3 && (id === 13 ? true : y0 <= 1 && id !== 8);
    if (above) y += fall;
    let o = 1, s = 1;
    if (POPPED.has(id)) { s = pop < 0.4 ? 1 + pop * 0.6 : Math.max(0, 1.24 - (pop - 0.4) * 2); o = pop >= 1 ? 0 : 1; }
    // the reset: changed sweets fade out and the starting ones back in
    const changed = POPPED.has(id) || above;
    if (t >= RESET[0] && changed) { y = y0; o = reset; s = 1; }
    out.push({ id, k, x, y, o, s });
  }));
  for (const n of NEW) out.push({ id: n.id, k: n.k, x: n.x, y: -1 + fall, o: t >= RESET[0] ? 1 - reset : 1, s: 1 });
  return out;
}

const Floaty = ({ k, left, top, d }: { k: number; left: number; top: number; d: number }) => (
  <span class="lk-bob" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, display: 'flex', animationDelay: `${d}s` }}><Sweet k={k} size={36} /></span>
);
const Twinkle = ({ left, top, d }: { left: number; top: number; d: number }) => (
  <span class="lk-twinkle" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, animationDelay: `${d}s` }}><Sparkle size={12} /></span>
);

export function Poster() {
  const profile = useProfile();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [t, setT] = useState(0);
  useEffect(() => {
    if (still) return;
    let raf = 0, last = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (now - last >= 80) { last = now; setT((now - t0) % LOOP); } // ~12 steps a second, like the pixel art
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const burst = t >= POP[0] && t < POP[0] + 520;
  const hop = t >= POP[0] + 50 && t < POP[0] + 350 ? -10 : t >= FALL[1] && t < FALL[1] + 200 ? -4 : 0;
  const plus = t >= POP[0] && t < POP[0] + 900;
  const lift = plus ? Math.floor(((t - POP[0]) / 900) * 6) * 3 : 0;

  return (
    <div role="img" aria-label={isBoy() ? 'Gem Blast: you cheer as a row of sapphires blasts on a board of gems' : 'Pastel Match: you cheer as a row of heart candies pops on a board of pastel sweets'} style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: 'repeating-linear-gradient(135deg, var(--pink-light) 0 16px, #FDE7EF 16px 32px)' }}>
      {/* the counter the board sits on, and a little shelf of sweets */}
      <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '26px', background: 'var(--pink)', boxShadow: '0 -4px 0 0 var(--pink-dark)' }} />
      <Floaty k={3} left={10} top={52} d={0.2} />
      <Floaty k={4} left={114} top={58} d={1.1} />
      <Floaty k={5} left={112} top={134} d={0.6} />
      <Twinkle left={14} top={120} d={0.3} />
      <Twinkle left={140} top={108} d={1.0} />
      <Twinkle left={232} top={30} d={0.6} />

      {profile && (
        <span aria-hidden="true" style={{ position: 'absolute', left: '32px', top: `${76 + hop}px` }}>
          <Avatar look={profile.look} width={82} height={120} alive />
        </span>
      )}

      <div style={{ position: 'absolute', left: `${BX}px`, top: `${BY}px`, width: `${5 * S + PADB * 2}px`, height: `${4 * S + PADB * 2}px`, background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }}>
        <div style={{ position: 'absolute', left: `${PADB}px`, top: `${PADB}px`, width: `${5 * S}px`, height: `${4 * S}px`, overflow: 'hidden', background: `repeating-conic-gradient(#FDE7EF 0 25%, #FFF7FA 0 50%) 0 0 / ${S * 2}px ${S * 2}px` }}>
          {t >= 350 && t < SWAP[0] + 100 && <span style={{ position: 'absolute', left: `${3 * S}px`, top: `${S}px`, width: `${S}px`, height: `${S * 2}px`, background: '#FFFFFF', boxShadow: 'inset 0 0 0 3px var(--pink-dark)' }} />}
          {frame(t).map((p) => p.o > 0 && (
            <span key={p.id} style={{ position: 'absolute', left: `${p.x * S}px`, top: `${Math.round(p.y * S)}px`, opacity: p.o, transform: p.s !== 1 ? `scale(${p.s})` : undefined }}>
              <Sweet k={p.k} size={S} />
            </span>
          ))}
          {burst && [[1, 2], [2, 2], [3, 2]].flatMap(([x, y], i) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], j) => {
            const d = Math.floor(((t - POP[0]) / 520) * 4) * 6 + 4;
            return <span key={`${i}${j}`} style={{ position: 'absolute', left: `${x * S + S / 2 - 6 + sx * d}px`, top: `${y * S + S / 2 - 6 + sy * d}px` }}><Sparkle size={12} colour={j % 2 ? '#FFFFFF' : '#FFE27A'} /></span>;
          }))}
        </div>
        {plus && <b style={{ position: 'absolute', left: `${PADB + 2 * S - 10}px`, top: `${PADB + 2 * S - 22 - lift}px`, fontSize: '22px', lineHeight: '26px', color: 'var(--ink)', textShadow: '2px 0 0 #FFF, -2px 0 0 #FFF, 0 2px 0 #FFF, 0 -2px 0 #FFF, 2px 2px 0 #FFF, -2px -2px 0 #FFF, 2px -2px 0 #FFF, -2px 2px 0 #FFF' }}>+30</b>}
      </div>
    </div>
  );
}
