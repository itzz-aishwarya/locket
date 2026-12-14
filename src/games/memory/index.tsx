import { gameName, type PictureSet } from './pictures';
// Memory Locket: a cosy pixel pairs game. Solo on three board sizes (fewest moves wins stars and a place on the circle's
// board), or a live duel with a friend in the circle (live.ts). The menu lists the duels waiting for a second player.
import { useState } from 'preact/hooks';
import { play } from '../../lib/sound';
import { supabase } from '../../lib/supabase';
import { useCloud } from '../../state/cloud';
import { PixelIcon } from '../../ui/icons';
import { G, Header, Stars } from '../../ui/wrap/Wrap';
import { myBest } from '../scores';
import { CardStyles } from './Card';
import { card, INK, note, R2 } from './bits';
import { DuelScreen } from './Duel';
import { cleanRoom, inviteText, newRoom, useOpenDuels } from './live';
import { InvitePicker } from '../../ui/InvitePicker';
import { takePendingRoom } from '../invite';
import { scoreId, SIZE_IDS, SIZES, type SizeId, starsFor } from './engine';
import { Leaderboard } from './Leaderboard';
import { MemoryPoster } from './Poster';
import { Solo } from './Solo';

export const META = { id: 'memory', name: 'Pair Up', tagline: 'Find the pairs, alone or in a duel' };

/** The game's poster on its Games card (350 × 200). */
export function Poster() {
  return <><CardStyles /><MemoryPoster /></>;
}

type View = { v: 'menu' } | { v: 'solo'; size: SizeId; set: PictureSet } | { v: 'duel'; room: string; host: boolean };

/** The game, full screen; Back returns to the Games tab. */
export function Game({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>(() => { const room = takePendingRoom('memory'); return room ? { v: 'duel', room, host: false } : { v: 'menu' }; }); // from a chat card: straight into the duel
  const [board, setBoard] = useState<SizeId | null>(null);
  const [toast, setToast] = useState('');
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const menu = () => setView({ v: 'menu' });
  return (
    <div class="screen" style={{ background: 'var(--bg)' }}>
      <CardStyles />
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
        {view.v === 'menu' && <Menu onExit={onExit} onBoard={() => setBoard(16)} say={say}
          onSolo={(size, set) => setView({ v: 'solo', size, set })} onDuel={(room, host) => setView({ v: 'duel', room, host })} />}
        {view.v === 'solo' && <Solo key={`${view.size}${view.set}`} size={view.size} set={view.set} onBack={menu} onBoard={() => setBoard(view.size)} />}
        {view.v === 'duel' && <DuelScreen key={view.room} room={view.room} host={view.host} size={16} onExit={menu} say={say} />}
        {board && <Leaderboard start={board} onClose={() => setBoard(null)} />}
      </div>
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
    </div>
  );
}

const FACES_KEY = 'locket.memory.faces';
const SET_KEY = 'locket.memory.set';
const SET_LABEL: Record<PictureSet, string> = { cute: 'Cute things', cool: 'Cool things', faces: "Friends' faces" };
const loadSet = (): PictureSet => { try { const v = localStorage.getItem(SET_KEY); if (v === 'cool' || v === 'faces' || v === 'cute') return v; return localStorage.getItem(FACES_KEY) === '1' ? 'faces' : 'cute'; } catch { return 'cute'; } };

function Menu({ onExit, onBoard, onSolo, onDuel, say }: { onExit: () => void; onBoard: () => void; onSolo: (s: SizeId, set: PictureSet) => void; onDuel: (room: string, host: boolean) => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const online = !!supabase && !!cloud.circle && !!cloud.me;
  const canFaces = cloud.members.length >= 2;
  const [setChoice, setSetChoice] = useState<PictureSet>(loadSet);
  const set: PictureSet = setChoice === 'faces' && !canFaces ? 'cute' : setChoice;
  const open = useOpenDuels();
  const [code, setCode] = useState('');
  const pickSet = (v: PictureSet) => { setSetChoice(v); try { localStorage.setItem(SET_KEY, v); } catch { /* ignore */ } };
  const [inviting, setInviting] = useState<string | null>(null); // the new room, while you pick who to invite
  const host = () => { play('tap'); setInviting(newRoom()); };
  const join = (room: string) => { play('tap'); onDuel(room, false); };
  const total = SIZE_IDS.reduce((n, s) => { const b = myBest(scoreId(s), 'all'); return n + (b === undefined ? 0 : starsFor(s, b)); }, 0);

  return (
    <>
      <Header title={gameName()} sub={`${total} of 9 stars`} onBack={onExit} backLabel="Back to Games"
        right={<button type="button" class="px-icon-btn" aria-label="Leaderboard" onClick={onBoard} style={{ width: '44px', height: '44px', background: '#FFE6A1' }}><PixelIcon grid={G.trophy} colours={{ X: INK, Y: '#FFD86A', C: 'var(--cream)' }} px={4} /></button>} />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '8px 20px 20px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <section style={{ ...card, background: 'linear-gradient(var(--pink-light) 0 52px, var(--cream) 52px)' }} aria-label="Solo">
          <h2 style={{ margin: '0 0 18px', fontSize: '20px', lineHeight: '24px' }}>Solo</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            {SIZE_IDS.map((s) => {
              const b = myBest(scoreId(s), 'all');
              return (
                <button key={s} type="button" class="px-btn" onClick={() => { play('tap'); onSolo(s, set); }} aria-label={`${SIZES[s].name}: ${SIZES[s].cols} by ${SIZES[s].rows}, ${s / 2} pairs${b === undefined ? '' : `, best ${b} moves`}`}
                  style={{ flex: '1 1 0', height: '96px', flexDirection: 'column', gap: '3px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-2)' }}>{SIZES[s].name}</span>
                  <span style={{ fontSize: '20px', lineHeight: '24px' }}>{SIZES[s].cols} × {SIZES[s].rows}</span>
                  <Stars n={b === undefined ? 0 : starsFor(s, b)} px={2} gap={1} />
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink-2)' }}>{b === undefined ? `${s / 2} pairs` : `best ${b}`}</span>
                </button>
              );
            })}
          </div>
          <div role="radiogroup" aria-label="Pictures" style={{ display: 'flex', gap: '8px', marginTop: '20px', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, marginRight: '4px' }}>Pictures</span>
            {(['cute', 'cool', 'faces'] as PictureSet[]).map((f) => (
              <button key={f} type="button" role="radio" aria-checked={set === f} disabled={f === 'faces' && !canFaces} onClick={() => pickSet(f)}
                style={{ flex: '1 1 0', height: '44px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '14px', fontWeight: 700, color: f === 'faces' && !canFaces ? 'var(--muted-2)' : INK, background: set === f ? 'var(--pink)' : 'var(--cream)', boxShadow: 'var(--ring-2)', cursor: f && !canFaces ? 'default' : 'pointer' }}>
                {SET_LABEL[f]}
              </button>
            ))}
          </div>
          <p style={{ ...note, margin: '12px 0 0' }}>Turn two cards over to find a pair. Fewer moves, more stars: 3 stars for a sharp memory.{!canFaces ? " Friends' faces join in once your circle has friends." : ''}</p>
        </section>

        <section style={{ ...card, background: 'linear-gradient(#D6ECFA 0 52px, var(--cream) 52px)' }} aria-label="Duel a friend">
          <h2 style={{ margin: '0 0 18px', fontSize: '20px', lineHeight: '24px' }}>Duel a friend</h2>
          {!online ? (
            <p style={{ ...note, margin: 0 }}>Duels are live, so they need the internet and your circle. Join a circle (or reconnect) to duel your friends. Solo works any time.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <button type="button" class="px-btn pink" onClick={host} style={{ height: '52px', fontSize: '18px' }}>Start a duel</button>
              <span style={note}>You get a room code and an invite goes to the group chat. Take turns; find a pair and go again. Most pairs wins!</span>
              <b style={{ fontSize: '16px', marginTop: '4px' }}>Open duels</b>
              {open.length === 0 ? <span style={note}>No one is waiting right now.</span> : open.map((d) => (
                <div key={d.room} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 8px 8px 12px', background: 'var(--cream)', boxShadow: 'var(--ring-4)' }}>
                  <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <b style={{ fontSize: '16px', lineHeight: '20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.host} is waiting</b>
                    <span style={note}>Room {d.room}</span>
                  </span>
                  <button type="button" class="px-btn pink" onClick={() => join(d.room)} style={{ height: '44px', padding: '0 18px', fontSize: '16px' }}>Join</button>
                </div>
              ))}
              <form onSubmit={(e) => { e.preventDefault(); if (code.length === 4) join(code); }} style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '4px' }}>
                <label style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700 }}>Got a room code?</span>
                  <input value={code} onInput={(e) => setCode(cleanRoom((e.target as HTMLInputElement).value))} placeholder="4K2P" maxLength={4} autoCapitalize="characters" autoComplete="off" spellcheck={false}
                    style={{ width: '100%', height: '44px', boxSizing: 'border-box', padding: '0 12px', fontSize: '20px', fontWeight: 700, letterSpacing: '4px', textTransform: 'uppercase', boxShadow: R2 }} />
                </label>
                <button type="submit" class="px-btn" disabled={code.length !== 4} style={{ height: '44px', padding: '0 18px', fontSize: '16px', alignSelf: 'flex-end' }}>Join</button>
              </form>
            </div>
          )}
        </section>
      </div>
      {inviting && <InvitePicker title="Who do you duel?" text={inviteText(inviting)} onClose={() => setInviting(null)} onSent={(who) => { say(who ? `Invite sent to ${who}!` : "Couldn't post the invite; share the room code instead."); onDuel(inviting, true); }} />}
    </>
  );
}
