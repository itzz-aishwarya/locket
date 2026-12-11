// The podium after a race: the track's sky, the top three standing on pastel pedestals (crown on the winner), everyone's
// time below, your best lap, and Race again / Done.
import { useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import type { Look } from '../../avatar/catalog';
import { BASE, BUTTER, CREAM, fmtTime, INK, type KartId, MINT, ordinal, PINK, PINKL, type TrackId } from './data';
import { Face, G, HEART_C, Icon, NOTE, SKY_X } from './ui';

export type Row = { id: string; name: string; look?: Look; kart: KartId; ms: number | null; me: boolean; left: boolean };

const PED: { place: number; bg: string; side: string; h: number }[] = [
  { place: 2, bg: PINK, side: 'var(--pink-dark)', h: 100 }, { place: 1, bg: BUTTER, side: '#F2C46B', h: 138 }, { place: 3, bg: MINT, side: '#9CCFB4', h: 78 },
];

export function Results({ track, rows, best, newBest, note, onDone, onAgain, againLabel }: {
  track: TrackId; rows: Row[]; best: { ms: number; lap: number } | null; newBest: boolean; note?: string;
  onDone: () => void; onAgain: () => void; againLabel: string;
}) {
  const mine = rows.findIndex((r) => r.me) + 1;
  // on shorter phones the podium is lower and its racers a little smaller, so they stay clear of the banner
  const [skyH, setSkyH] = useState(400);
  const short = skyH < 360, k = short ? Math.max(0.5, (skyH - 226) / 138) : 1, av = short ? 0.8 : 1;
  const myRow = rows[mine - 1];
  const head = !myRow || myRow.ms === null ? 'Race over!' : mine === 1 ? 'You won!' : `You came ${mine}${ordinal(mine)}!`;
  const win = rows[0]?.ms ?? null;
  return (
    <div class="lk-pop-in" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      <style>{CSS}</style>
      {/* the sky with the podium */}
      <div ref={(el) => { if (el && Math.abs(el.clientHeight - skyH) > 2) setSkyH(el.clientHeight); }} style={{ position: 'relative', flex: 'none', height: 'min(400px, 46%)', minHeight: '300px', overflow: 'hidden', boxShadow: '0 4px 0 0 var(--ink)',
        backgroundColor: '#BFE3F5', backgroundImage: `url(${BASE}rally_sky_${track}.png)`, backgroundSize: '1200px 400px', backgroundPosition: `${-SKY_X[track] * 2}px bottom`, backgroundRepeat: 'repeat-x', imageRendering: 'pixelated' }}>
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} class="rl-petal" aria-hidden="true" style={{ left: `${(i * 53 + 17) % 380}px`, animationDelay: `${-(i * 0.73) % 6}s`, background: ['var(--pink)', '#FFFFFF', 'var(--pink-dark)', '#FFE6A1'][i % 4] }} />
        ))}
        <div style={{ position: 'absolute', left: '50px', right: '50px', top: '56px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PINK, boxShadow: `var(--ring-4), var(--block-8), inset 0 4px 0 0 ${PINKL}, inset 0 -4px 0 0 var(--pink-dark)` }}>
          <h2 role="status" style={{ margin: 0, fontSize: '26px', lineHeight: '30px' }}>{head}</h2>
        </div>
        <div style={{ position: 'absolute', left: '36px', bottom: 0, display: 'flex', alignItems: 'flex-end' }}>
          {PED.map((p) => {
            const r = rows[p.place - 1], h = Math.round(p.h * k);
            return (
              <div key={p.place} style={{ position: 'relative', width: '106px', marginRight: '4px' }}>
                {r && (
                  <span style={{ position: 'absolute', left: `${Math.round(53 - 34 * av)}px`, bottom: `${h - 4}px`, display: 'flex' }}>
                    {r.look && <Avatar look={r.look} width={Math.round(68 * av)} height={Math.round(100 * av)} alive />}
                    {p.place === 1 && <span style={{ position: 'absolute', left: `${Math.round(20 * av)}px`, top: '-22px' }} class="rl-crown"><Icon g={G.crown} px={4} c={{ X: INK, Y: '#FFD86A' }} /></span>}
                  </span>
                )}
                <div style={{ height: `${h}px`, background: p.bg, boxShadow: `var(--ring-4), inset 0 4px 0 0 rgba(255,255,255,.55), inset -8px 0 0 0 ${p.side}`, display: 'flex', justifyContent: 'center', paddingTop: short ? '6px' : '12px', boxSizing: 'border-box' }}>
                  <b style={{ fontSize: short ? '34px' : '44px', lineHeight: short ? '34px' : '44px' }}>{p.place}</b><b style={{ fontSize: '18px', lineHeight: '22px' }}>{ordinal(p.place)}</b>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* everyone's times */}
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '20px 16px 8px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {rows.map((r, i) => (
          <div key={r.id} style={{ flex: 'none', height: '46px', display: 'flex', alignItems: 'center', gap: '10px', padding: '0 12px', background: r.me ? PINKL : CREAM, boxShadow: r.me ? 'var(--ring-4), 0 4px 0 0 var(--ink)' : 'var(--ring-2), 0 4px 0 0 var(--ink)', opacity: r.left ? 0.6 : 1 }}>
            <b style={{ width: '40px', fontSize: '17px' }}>{i + 1}{ordinal(i + 1)}</b>
            <Face look={r.look} size={40} ring={false} bg={r.me ? PINK : 'var(--bg)'} />
            <b style={{ flex: '1 1 auto', minWidth: 0, fontSize: '17px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</b>
            <span style={{ fontSize: '16px', fontWeight: 600 }}>{r.ms === null ? (r.left ? 'left' : '—') : fmtTime(r.ms, true)}</span>
            <span style={{ width: '58px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', color: '#C94E7C', fontWeight: 700, fontSize: '15px' }}>
              {i === 0 && r.ms !== null ? <Icon g={G.heart} px={2} c={HEART_C} /> : r.ms !== null && win !== null ? `+${((r.ms - win) / 1000).toFixed(1)}` : ''}
            </span>
          </div>
        ))}
        <span style={{ ...NOTE, textAlign: 'center', fontSize: '15px', marginTop: '2px' }}>
          {best ? `Best lap ${fmtTime(best.ms)} on lap ${best.lap}` : ''}{newBest ? ' · New best!' : ''}
        </span>
        {note && <span style={{ ...NOTE, textAlign: 'center' }}>{note}</span>}
      </div>
      <div style={{ flex: 'none', display: 'flex', gap: '20px', padding: '10px 16px 36px' }}>
        <button type="button" class="px-btn" onClick={onDone} style={{ width: '140px', height: '56px', fontSize: '18px' }}>Done</button>
        <button type="button" class="px-btn pink" onClick={onAgain} style={{ flex: '1 1 auto', height: '56px', fontSize: '18px' }}>{againLabel}</button>
      </div>
    </div>
  );
}

const CSS = `
.rl-petal { position: absolute; top: 0; width: 6px; height: 4px; animation: rl-fall 6s steps(48) infinite both; }
@keyframes rl-fall { 0% { transform: translate(0, 70px); opacity: 0; } 10% { opacity: 1; } 50% { transform: translate(18px, 200px); } 90% { opacity: 1; } 100% { transform: translate(4px, 330px); opacity: 0; } }
.rl-crown { animation: rl-crown 1.6s steps(2) infinite; }
@keyframes rl-crown { 50% { transform: translateY(-3px); } }
@media (prefers-reduced-motion: reduce) { .rl-petal, .rl-crown { animation: none; } }
`;
