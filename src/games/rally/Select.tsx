// The menu: pick your kart (a carousel, with its stats as hearts) and a track (a still of the real road, the circle's best
// time), then Practice against the computer or Race friends live. Races waiting in their lobby are listed to join.
import { useEffect, useState } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { supabase } from '../../lib/supabase';
import { useCloud } from '../../state/cloud';
import { Header } from '../../ui/wrap/Wrap';
import { loadScores, myBest } from '../scores';
import { CREAM, fmtTime, gameName, INK, kartIdsFor, KARTS, type KartId, PINK, PINKL, TRACK_IDS, trackSkin, type TrackId } from './data';
import { type OpenRoom, useOpenRooms } from './live';
import { scoreIds } from './Race';
import { G, Hearts, Icon, KartPic, LABEL, NOTE, RAISED, SKY_X, Stars, THUMB_VIEW, useTrackThumb, WALLPAPER } from './ui';

type Best = { ms: number; who: string } | null;
/** The circle's best race time per track (falls back to your own when the server has no scores table or you're offline). */
function useBests(): Record<TrackId, Best> {
  const cloud = useCloud();
  const mine = () => Object.fromEntries(TRACK_IDS.map((t) => { const b = myBest(scoreIds(t).race, 'all'); return [t, b === undefined ? null : { ms: b, who: 'You' }]; })) as Record<TrackId, Best>;
  const [bests, setBests] = useState<Record<TrackId, Best>>(mine);
  useEffect(() => {
    let live = true;
    if (!supabase || !cloud.circle) return;
    Promise.all(TRACK_IDS.map((t) => loadScores(scoreIds(t).race, 'all', true).catch(() => null))).then((all) => {
      if (!live) return;
      const own = mine();
      setBests(Object.fromEntries(TRACK_IDS.map((t, i) => {
        const top = all[i]?.[0];
        if (!top) return [t, own[t]];
        const better = own[t] && own[t]!.ms < top.score ? own[t] : { ms: top.score, who: top.member.user_id === cloud.me ? 'You' : top.member.name };
        return [t, better];
      })) as Record<TrackId, Best>);
    });
    return () => { live = false; };
  }, [cloud.circle]);
  return bests;
}

export function Select({ look, kart, track, onKart, onTrack, onPractice, onHost, onJoin, onExit }: {
  look?: Look; kart: KartId; track: TrackId; onKart: (k: KartId) => void; onTrack: (t: TrackId) => void;
  onPractice: () => void; onHost: () => void; onJoin: (r: OpenRoom) => void; onExit: () => void;
}) {
  const cloud = useCloud();
  const online = !!supabase && !!cloud.circle && !!cloud.me;
  const rooms = useOpenRooms();
  const bests = useBests();
  const ids = kartIdsFor(), i = Math.max(0, ids.indexOf(kart)), k = KARTS[kart];
  const turn = (d: number) => { play('tap'); onKart(ids[(i + d + ids.length) % ids.length]); };
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box', ...WALLPAPER }}>
      <Header title={gameName()} onBack={onExit} backLabel="Back to Games" />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '4px 16px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span style={LABEL}>Pick your kart</span>
        <section aria-label="Kart" style={{ flex: 'none', position: 'relative', background: CREAM, boxShadow: RAISED, marginBottom: '8px' }}>
          <div style={{ position: 'relative', height: '160px', overflow: 'hidden', background: 'repeating-linear-gradient(90deg, var(--cream-2) 0 10px, var(--pink-pale) 10px 20px)', boxShadow: 'inset 0 -2px 0 0 var(--shade-3)' }}>
            <span aria-hidden="true" style={{ position: 'absolute', left: '-36px', top: '50px', opacity: 0.55 }}><KartPic kart={ids[(i + ids.length - 1) % ids.length]} look={look} scale={2} /></span>
            <span aria-hidden="true" style={{ position: 'absolute', right: '-36px', top: '50px', opacity: 0.55 }}><KartPic kart={ids[(i + 1) % ids.length]} look={look} scale={2} /></span>
            <span aria-hidden="true" style={{ position: 'absolute', left: '95px', top: '138px', width: '168px', height: '14px', borderRadius: '50%', background: 'rgba(233,138,168,.35)' }} />
            <span key={kart} class="lk-pop-in" style={{ position: 'absolute', left: '83px', top: '-6px' }}><KartPic kart={kart} look={look} scale={3} /></span>
            <button type="button" class="px-icon-btn" aria-label="Previous kart" onClick={() => turn(-1)} style={{ position: 'absolute', left: '12px', top: '62px', width: '32px', height: '36px', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)' }}><Icon g={G.left} px={2} /></button>
            <button type="button" class="px-icon-btn" aria-label="Next kart" onClick={() => turn(1)} style={{ position: 'absolute', right: '12px', top: '62px', width: '32px', height: '36px', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)' }}><Icon g={G.right} px={2} /></button>
          </div>
          <div style={{ padding: '10px 0 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            <b role="status" style={{ fontSize: '19px', lineHeight: '22px' }}>{k.title}</b>
            <div style={{ display: 'grid', gridTemplateColumns: '90px auto', rowGap: '4px', alignItems: 'center' }}>
              {([['SPEED', k.speed], ['GRIP', k.grip], ['BOOST', k.boost]] as const).map(([l, n]) => [<span key={l} style={{ ...LABEL, fontSize: '16px' }}>{l}</span>, <Hearts key={`${l}h`} n={n} label={l.toLowerCase()} />])}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>{ids.map((x) => <span key={x} style={{ width: '8px', height: '8px', background: x === kart ? 'var(--pink-hot)' : 'var(--shade-3)' }} />)}</div>
          </div>
        </section>

        <span style={LABEL}>Pick a track</span>
        <div role="radiogroup" aria-label="Track" style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '6px' }}>
          {TRACK_IDS.map((t) => <TrackCard key={t} t={t} on={t === track} best={bests[t]} onPick={() => { play('tap'); onTrack(t); }} />)}
        </div>

        {online && rooms.length > 0 && (
          <>
            <span style={LABEL}>Races waiting for you</span>
            {rooms.map((r) => (
              <div key={r.room} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 8px 8px 12px', background: PINKL, boxShadow: RAISED }}>
                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <b style={{ fontSize: '16px', lineHeight: '20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.host} is racing</b>
                  <span style={NOTE}>{trackSkin(r.track).title} · {r.count} of 4</span>
                </span>
                <button type="button" class="px-btn pink" onClick={() => onJoin(r)} style={{ height: '44px', padding: '0 18px', fontSize: '16px' }}>Join</button>
              </div>
            ))}
          </>
        )}
        <span style={{ ...NOTE, textAlign: 'center' }}>Racing tips: tilt your phone to steer (the arrows work too) · drive through a gift box for a surprise, then press ITEM: a heart boost (speed), a bubble shield (ignores a bump), or a bow peel (drops a slippery bow for the one behind you) · hold DRIFT as the countdown hits GO for a rocket start · tuck in behind a rival to slipstream, then pull out to pass · drift through a bend and let go for a boost (drift again soon to chain it)</span>
        {!online && <span style={{ ...NOTE, textAlign: 'center' }}>Racing friends is live, so it needs the internet and your circle. Practice works any time.</span>}
      </div>
      <div style={{ flex: 'none', display: 'flex', gap: '20px', padding: '10px 16px 10px' }}>
        <button type="button" class="px-btn" onClick={onPractice} style={{ width: '150px', height: '56px', fontSize: '18px' }}>Practice</button>
        <button type="button" class="px-btn pink" disabled={!online} onClick={onHost} style={{ flex: '1 1 auto', height: '56px', fontSize: '18px' }}>Race friends</button>
      </div>
    </div>
  );
}

function TrackCard({ t, on, best, onPick }: { t: TrackId; on: boolean; best: Best; onPick: () => void }) {
  const thumb = useTrackThumb(t, THUMB_VIEW, 3000, SKY_X[t]);
  const info = trackSkin(t);
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} aria-label={`${info.title}, ${info.stars} of 3 stars${best ? `, best ${fmtTime(best.ms)} by ${best.who}` : ''}`}
      style={{ flex: 'none', position: 'relative', height: '60px', display: 'flex', alignItems: 'stretch', padding: 0, border: 0, borderRadius: 0, fontFamily: 'inherit', color: INK, cursor: 'pointer', textAlign: 'left',
        background: on ? PINK : CREAM, boxShadow: on ? `${RAISED}, inset 0 4px 0 0 ${PINKL}, inset 0 -4px 0 0 var(--pink-dark)` : RAISED }}>
      <span style={{ flex: 'none', width: '120px', height: '60px', background: '#E9F5E4', boxShadow: '2px 0 0 0 var(--ink)' }}>
        {thumb && <img src={thumb} alt="" width={120} height={60} style={{ display: 'block', imageRendering: 'pixelated' }} />}
      </span>
      <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '4px', padding: '0 10px 0 16px' }}>
        <b style={{ fontSize: '18px', lineHeight: '20px', whiteSpace: 'nowrap' }}>{info.title}</b>
        <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '15px', fontWeight: 600, color: on ? '#9A5A78' : 'var(--ink-2)' }}>3 laps</span>
          <Stars n={info.stars} />
          {best && <span style={{ marginLeft: 'auto', fontSize: '13px', fontWeight: 700, color: on ? INK : 'var(--ink-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmtTime(best.ms)} {best.who}</span>}
        </span>
      </span>
    </button>
  );
}
