// Snake Royale (decision 100): 2–4 snakes on one board, petals and gold stars to eat, last one slithering wins. Solo
// on your own any time; live with the circle in a room the host's phone runs (live.ts).
import { useEffect, useRef, useState } from 'preact/hooks';
import { play } from '../../lib/sound';
import { supabase } from '../../lib/supabase';
import { useCloud } from '../../state/cloud';
import { InvitePicker } from '../../ui/InvitePicker';
import { Header } from '../../ui/wrap/Wrap';
import { takePendingRoom } from '../invite';
import { Face } from '../memory/bits';
import { loadScores, myBest, type ScoreRow } from '../scores';
import { note, RAISED } from '../memory/bits';
import { drawFrame } from './Arena';
import { newWorld, step } from './engine';
import { cleanRoom, frameOf, inviteText, newRoom, type Room, useOpenRooms } from './live';
import { RoomScreen, RoomView, SCORE_ID, Solo } from './Play';

export const META = { id: 'snake', name: 'Snake Royale', tagline: 'Last snake slithering wins · 2 to 4 of you' };

/** The poster: four snakes mid-round on the board, petals about. */
export function Poster() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = cv.current?.getContext('2d'); if (!g) return;
    const w = newWorld([{ id: 'a', bot: true }, { id: 'b', bot: true }, { id: 'c', bot: true }, { id: 'd', bot: true }], 41);
    for (let i = 0; i < 60; i++) step(w);
    g.save(); g.scale(0.75, 0.75); drawFrame(g, frameOf(w), 0); g.restore();
  }, []);
  return (
    <div role="img" aria-label="Snake Royale: four snakes winding round a board of petals" style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: '#C6E6AE' }}>
      <canvas ref={cv} width={264} height={330} style={{ position: 'absolute', left: '62px', top: '-70px', width: '264px', height: '330px', imageRendering: 'pixelated', border: '5px solid #C99A62', boxShadow: 'var(--ring-4), inset 0 0 0 2px #E3BE8E' }} />
    </div>
  );
}

type View = { v: 'menu' } | { v: 'solo' } | { v: 'room'; room: string; host: boolean };

export function Game({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>(() => { const room = takePendingRoom('snake'); return room ? { v: 'room', room, host: false } : { v: 'menu' }; });
  const [board, setBoard] = useState(false);
  const [toast, setToast] = useState('');
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const mock = import.meta.env.DEV ? new URLSearchParams(location.search).get('mock') : null;
  return (
    <div class="screen" style={{ background: 'var(--bg)' }}>
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
        {mock && <MockRoom phase={mock} onExit={onExit} say={say} />}
        {!mock && view.v === 'menu' && <Menu onExit={onExit} onSolo={() => setView({ v: 'solo' })} onRoom={(room, host) => setView({ v: 'room', room, host })} onBoard={() => setBoard(true)} say={say} />}
        {!mock && view.v === 'solo' && <Solo onBack={() => setView({ v: 'menu' })} onBoard={() => setBoard(true)} />}
        {!mock && view.v === 'room' && <RoomScreen key={view.room} room={view.room} host={view.host} onExit={() => setView({ v: 'menu' })} say={say} />}
        {board && <Board onClose={() => setBoard(false)} />}
      </div>
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
    </div>
  );
}

function Menu({ onExit, onSolo, onRoom, onBoard, say }: { onExit: () => void; onSolo: () => void; onRoom: (room: string, host: boolean) => void; onBoard: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const online = !!supabase && !!cloud.circle && !!cloud.me;
  const rooms = useOpenRooms();
  const [inviting, setInviting] = useState<string | null>(null);
  const [code, setCode] = useState('');
  return (
    <>
      <Header title="Snake Royale" sub="Last snake slithering wins" onBack={onExit} backLabel="Back to Games" />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '4px 20px 16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={card}>
          <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>Solo</h2>
          <p style={{ ...note, margin: '6px 0 12px' }}>Just you: eat blossoms to grow as long as you can, dodge the fence and your own tail. Points go to the circle's board.</p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" class="px-btn pink" onClick={() => { play('tap'); onSolo(); }} style={{ flex: '1 1 0', height: '52px', fontSize: '20px' }}>Play</button>
            <button type="button" class="px-btn" onClick={onBoard} style={{ height: '52px', padding: '0 16px', fontSize: '16px' }}>Board</button>
          </div>
        </div>
        <div style={card}>
          <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>With friends</h2>
          <p style={{ ...note, margin: '6px 0 12px' }}>2 to 4 of the circle on one board, live. Empty seats can be bots.</p>
          <button type="button" class="px-btn pink" disabled={!online} onClick={() => { play('tap'); setInviting(newRoom()); }} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Open a room</button>
          {!online && <p style={{ ...note, margin: '10px 0 0' }}>Live rooms need the internet and your circle. Solo works any time.</p>}
        </div>
        {rooms.length > 0 && (
          <div style={card}>
            <h2 style={{ margin: '0 0 8px', fontSize: '18px', lineHeight: '22px' }}>Rooms open now</h2>
            {rooms.map((r) => (
              <div key={r.room} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 8px 8px 12px', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)', marginBottom: '8px' }}>
                <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: '16px' }}>{r.host}'s room</b><span style={note}>{r.count} of 4</span></span>
                <button type="button" class="px-btn pink" onClick={() => { play('tap'); onRoom(r.room, false); }} style={{ height: '44px', padding: '0 18px', fontSize: '16px' }}>Join</button>
              </div>
            ))}
          </div>
        )}
        <div style={card}>
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', lineHeight: '22px' }}>Join with a code</h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <label class="px-field" style={{ flex: '1 1 auto', height: '44px' }}><input type="text" value={code} placeholder="ABCD" maxLength={4} autoCapitalize="characters" autoComplete="off" onInput={(e) => setCode(cleanRoom((e.target as HTMLInputElement).value))} /></label>
            <button type="button" class="px-btn" disabled={code.length < 4 || !online} onClick={() => { play('tap'); onRoom(code, false); }} style={{ height: '44px', padding: '0 16px', fontSize: '16px' }}>Join</button>
          </div>
        </div>
      </div>
      {inviting && <InvitePicker title="Who do you invite?" text={inviteText(inviting)} onClose={() => setInviting(null)} onSent={(who) => { say(who ? `Invite sent to ${who}!` : "Couldn't post the invite, but friends can still join from Games."); onRoom(inviting, true); }} />}
    </>
  );
}
const card = { background: 'var(--cream)', boxShadow: RAISED, padding: '14px', boxSizing: 'border-box' } as const;

/** Development only: the live screens with a made-up room (?mock=lobby|playing|over). */
function MockRoom({ phase, onExit, say }: { phase: string; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const me = cloud.me ?? 'me', ids = [me, 'f1', 'bot-0', 'bot-1'];
  const w = newWorld(ids.map((id) => ({ id, bot: id.startsWith('bot') })), 21);
  for (let i = 0; i < 40; i++) step(w);
  const st: Room = {
    room: 'MOCK', status: 'ready', host: true, phase: phase as Room['phase'], round: 1,
    players: ids.map((id, seat) => ({ id, name: ['You', 'Pavithra', 'Mochi', 'Suki'][seat], here: true, host: seat === 0, seat })),
    fill: true, startAt: Date.now() + 2000, frame: phase === 'lobby' ? null : frameOf(w),
    results: phase === 'over' ? [{ id: me, score: 212 }, { id: 'f1', score: 160 }, { id: 'bot-1', score: 98 }, { id: 'bot-0', score: 44 }] : null, react: null,
  };
  const acts = { start() {}, again() {}, setFill() {}, steer() {}, react() {} };
  return <RoomView room="MOCK" st={st} acts={acts} onExit={onExit} say={say} />;
}

/** The circle's board: everyone's best solo score. */
function Board({ onClose }: { onClose: () => void }) {
  const cloud = useCloud();
  const [rows, setRows] = useState<ScoreRow[] | null | undefined>(undefined);
  useEffect(() => { let live = true; loadScores(SCORE_ID, 'all').then((r) => { if (live) setRows(r); }, () => { if (live) setRows(null); }); return () => { live = false; }; }, []);
  const mine = myBest(SCORE_ID, 'all');
  return (
    <>
      <div class="lk-dim" style={{ top: 'calc(-1 * var(--top-shift, 0px))' }} onClick={onClose} />
      <div class="lk-sheet lk-pop-in" role="dialog" aria-label="Snake Royale leaderboard">
        <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px' }}>Longest runs</h2>
        <span style={note}>Best solo score each · yours {mine ?? '–'}</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '12px 0', maxHeight: '320px', overflowY: 'auto' }}>
          {rows === undefined && <span style={note}>Loading…</span>}
          {rows === null && <span style={note}>Can't reach the circle right now.</span>}
          {rows && rows.length === 0 && <span style={note}>No one has played yet.</span>}
          {rows && rows.map((r, i) => (
            <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 8px', background: r.member.user_id === cloud.me ? 'var(--pink-light)' : 'var(--cream-2)', boxShadow: 'var(--ring-2)' }}>
              <b style={{ width: '22px' }}>{i + 1}.</b><Face look={r.member.look} size={28} /><b style={{ flex: '1 1 auto' }}>{r.member.user_id === cloud.me ? 'You' : r.member.name}</b><span style={{ fontWeight: 700 }}>{r.score}</span>
            </div>
          ))}
        </div>
        <button type="button" class="px-btn" onClick={onClose} style={{ width: '100%', height: '44px', fontSize: '16px' }}>Close</button>
      </div>
    </>
  );
}
